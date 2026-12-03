BEGIN;

-- WALLET NUMERIC SECURITY

ALTER TABLE public.member_wallets
ADD CONSTRAINT wallet_finite_balance
CHECK (
    balance <> 'NaN'::numeric
    AND locked_balance <> 'NaN'::numeric
);

-- TRANSACTION NUMERIC SECURITY

ALTER TABLE public.wallet_transactions
ADD CONSTRAINT transaction_finite_amounts
CHECK (
    amount <> 'NaN'::numeric
    AND balance_before <> 'NaN'::numeric
    AND balance_after <> 'NaN'::numeric
);

-- RESTRICT DIRECT DEPOSIT INSERT

REVOKE INSERT ON public.deposits
FROM service_role;

GRANT INSERT (
    user_id,
    amount,
    currency,
    network,
    wallet_address,
    transaction_hash,
    status,
    is_simulation
)
ON public.deposits
TO service_role;


-- ADMIN DEPOSIT REVIEW FUNCTION

CREATE OR REPLACE FUNCTION public.review_simulated_deposit(
    p_admin_id uuid,
    p_deposit_id uuid,
    p_action text,
    p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_deposit public.deposits%ROWTYPE;
    v_wallet public.member_wallets%ROWTYPE;
    v_new_balance numeric(24,8);
    v_transaction_id uuid;
BEGIN

    -- VERIFY ADMIN

    PERFORM 1
    FROM public.admin_users
    WHERE id = p_admin_id
      AND status = 'ACTIVE'
      AND role IN ('SUPER_ADMIN', 'ADMIN')
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Unauthorized admin';
    END IF;

    -- VALIDATE ACTION

    IF p_action IS NULL
       OR p_action NOT IN ('APPROVED', 'REJECTED') THEN
        RAISE EXCEPTION 'Invalid deposit action';
    END IF;

    IF p_action = 'REJECTED'
       AND (
           p_reason IS NULL
           OR length(trim(p_reason)) = 0
           OR length(p_reason) > 500
       ) THEN
        RAISE EXCEPTION 'Valid rejection reason required';
    END IF;

    -- LOCK DEPOSIT

    SELECT *
    INTO v_deposit
    FROM public.deposits
    WHERE id = p_deposit_id
      AND is_simulation = true
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Deposit not found';
    END IF;

    IF v_deposit.status <> 'PENDING' THEN
        RAISE EXCEPTION 'Deposit already reviewed';
    END IF;

    -- APPROVE SIMULATED DEPOSIT

    IF p_action = 'APPROVED' THEN

        PERFORM 1
        FROM public.profile
        WHERE id = v_deposit.user_id
          AND status = 'ACTIVE'
        FOR SHARE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Member is not active';
        END IF;

        SELECT *
        INTO v_wallet
        FROM public.member_wallets
        WHERE user_id = v_deposit.user_id
          AND wallet_type = 'DEPOSIT'
          AND currency = 'USDT'
          AND is_simulation = true
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Deposit wallet not found';
        END IF;

        v_new_balance :=
            v_wallet.balance
            + v_deposit.converted_amount;

        UPDATE public.member_wallets
        SET balance = v_new_balance
        WHERE id = v_wallet.id;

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
            v_deposit.converted_amount,
            v_wallet.balance,
            v_new_balance,
            'DEPOSIT',
            v_deposit.id::text,
            'SIM_DEPOSIT:' || v_deposit.id::text,
            'Approved simulated deposit',
            true
        )
        RETURNING id INTO v_transaction_id;

    END IF;

    -- UPDATE DEPOSIT STATUS

    UPDATE public.deposits
    SET
        status = p_action,
        reviewed_by = p_admin_id,
        reviewed_at = now(),
        rejection_reason = CASE
            WHEN p_action = 'REJECTED'
            THEN trim(p_reason)
            ELSE NULL
        END
    WHERE id = p_deposit_id;

    -- ADMIN AUDIT LOG

    INSERT INTO public.admin_audit_logs (
        admin_user_id,
        action,
        details
    )
    VALUES (
        p_admin_id,
        'SIM_DEPOSIT_' || p_action,
        jsonb_build_object(
            'deposit_id', v_deposit.id,
            'user_id', v_deposit.user_id,
            'currency', v_deposit.currency,
            'amount', v_deposit.amount,
            'converted_amount', v_deposit.converted_amount,
            'transaction_id', v_transaction_id,
            'reason', CASE
                WHEN p_action = 'REJECTED'
                THEN trim(p_reason)
                ELSE NULL
            END,
            'is_simulation', true
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'deposit_id', p_deposit_id,
        'status', p_action,
        'transaction_id', v_transaction_id,
        'is_simulation', true
    );

END;
$$;

-- FUNCTION ACCESS SECURITY

REVOKE ALL ON FUNCTION
public.review_simulated_deposit(uuid, uuid, text, text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.review_simulated_deposit(uuid, uuid, text, text)
TO service_role;

COMMIT;
