BEGIN;

CREATE OR REPLACE FUNCTION public.credit_simulated_income(
    p_user_id uuid,
    p_income_type text,
    p_event_key text,
    p_amount numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$

DECLARE
    v_member_status text;
    v_wallet public.member_wallets%ROWTYPE;
    v_existing public.simulated_income_events%ROWTYPE;

    v_event_id uuid;
    v_transaction_id uuid;

    v_remaining numeric;
    v_credit numeric(24,8) := 0;
    v_cancelled numeric(24,8);
    v_new_balance numeric(24,8);

    v_status text;

BEGIN

    -- VALIDATE INPUT

    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Member ID required';
    END IF;

    IF p_income_type IS NULL
       OR p_income_type NOT IN (
           'IGNITE',
           'INFINITY',
           'PULSE',
           'SYNERGY',
           'PRESTIGE'
       ) THEN
        RAISE EXCEPTION 'Invalid income type';
    END IF;

    IF p_event_key IS NULL
       OR length(trim(p_event_key)) = 0
       OR length(p_event_key) > 500 THEN
        RAISE EXCEPTION 'Invalid event key';
    END IF;

    IF p_amount IS NULL
       OR p_amount = 'NaN'::numeric
       OR p_amount <= 0
       OR p_amount >= 10000000000000000
       OR p_amount <> trunc(p_amount, 8) THEN
        RAISE EXCEPTION 'Invalid income amount';
    END IF;

    -- REQUIRE READ COMMITTED

    IF current_setting('transaction_isolation')
       <> 'read committed' THEN
        RAISE EXCEPTION
            'Income processing requires READ COMMITTED';
    END IF;

    -- SERIALIZE INCOME PER MEMBER

    PERFORM pg_advisory_xact_lock(
        hashtextextended(
            'ULTRON_SIM_INCOME:' || p_user_id::text,
            0
        )
    );

    -- VERIFY MEMBER

    SELECT status::text
    INTO v_member_status
    FROM public.profile
    WHERE id = p_user_id
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member not found';
    END IF;

    -- CHECK DUPLICATE EVENT

    SELECT *
    INTO v_existing
    FROM public.simulated_income_events
    WHERE event_key = p_event_key;

    IF FOUND THEN

        IF v_existing.user_id <> p_user_id
           OR v_existing.income_type <> p_income_type
           OR v_existing.calculated_amount <> p_amount THEN
            RAISE EXCEPTION 'Income event key conflict';
        END IF;

        RETURN jsonb_build_object(
            'success', true,
            'duplicate', true,
            'event_id', v_existing.id,
            'status', v_existing.status,
            'credited_amount',
                v_existing.credited_amount::text,
            'is_simulation', true
        );

    END IF;

    -- BLOCKED MEMBER PROTECTION

    IF v_member_status = 'BLOCKED' THEN

        v_status := 'BLOCKED';
        v_credit := 0;

    ELSIF v_member_status <> 'ACTIVE'
          OR v_member_status IS NULL THEN

        RAISE EXCEPTION 'Invalid member status';

    ELSE

        -- CHECK OVERALL INCOME CAP

        SELECT remaining_income
        INTO v_remaining
        FROM public.get_simulated_income_cap(
            p_user_id
        );

        IF v_remaining IS NULL THEN
            RAISE EXCEPTION 'Income cap unavailable';
        END IF;

        v_credit := trunc(
            LEAST(
                p_amount,
                GREATEST(v_remaining, 0)
            ),
            8
        );

        IF v_credit = 0 THEN

            v_status := 'CAP_REACHED';

        ELSIF v_credit < p_amount THEN

            v_status := 'PARTIAL';

        ELSE

            v_status := 'CREDITED';

        END IF;

    END IF;

    v_cancelled := p_amount - v_credit;

    -- RECORD INCOME EVENT

    INSERT INTO public.simulated_income_events (
        user_id,
        income_type,
        event_key,
        calculated_amount,
        credited_amount,
        cancelled_amount,
        status,
        is_simulation
    )
    VALUES (
        p_user_id,
        p_income_type,
        p_event_key,
        p_amount,
        v_credit,
        v_cancelled,
        v_status,
        true
    )
    RETURNING id INTO v_event_id;

    -- CREDIT INCOME WALLET

    IF v_credit > 0 THEN

        SELECT *
        INTO v_wallet
        FROM public.member_wallets
        WHERE user_id = p_user_id
          AND wallet_type::text = p_income_type
          AND currency = 'USDT'
          AND is_simulation = true
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Income wallet not found';
        END IF;

        v_new_balance :=
            v_wallet.balance + v_credit;

        UPDATE public.member_wallets
        SET
            balance = v_new_balance,
            updated_at = now()
        WHERE id = v_wallet.id;

        -- WALLET TRANSACTION HISTORY

        INSERT INTO public.wallet_transactions (
            wallet_id,
            transaction_type,
            amount,
            balance_before,
            balance_after,
            reference_type,
            reference_id,
            idempotency_key,
            description,
            is_simulation
        )
        VALUES (
            v_wallet.id,
            'CREDIT',
            v_credit,
            v_wallet.balance,
            v_new_balance,
            'SIM_INCOME',
            v_event_id::text,
            'SIM_INCOME:' || v_event_id::text,
            p_income_type || ' simulated income',
            true
        )
        RETURNING id INTO v_transaction_id;

    END IF;

    -- RETURN RESULT

    RETURN jsonb_build_object(
        'success', true,
        'duplicate', false,
        'event_id', v_event_id,
        'transaction_id', v_transaction_id,
        'income_type', p_income_type,
        'calculated_amount', p_amount::text,
        'credited_amount', v_credit::text,
        'cancelled_amount', v_cancelled::text,
        'status', v_status,
        'is_simulation', true
    );

END;

$function$;

-- PRIVATE ENGINE ACCESS

REVOKE ALL ON FUNCTION
public.credit_simulated_income(
    uuid, text, text, numeric
)
FROM PUBLIC, anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;