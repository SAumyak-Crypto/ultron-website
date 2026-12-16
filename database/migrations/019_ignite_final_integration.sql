BEGIN;

-- ==========================================
-- 1. PROCESSED DEPOSIT HISTORY
-- ==========================================

CREATE TABLE public.simulated_ignite_processed_deposits (

    deposit_id uuid PRIMARY KEY
        REFERENCES public.deposits(id)
        ON DELETE RESTRICT,

    processed_at timestamptz NOT NULL
        DEFAULT now(),

    processing_status text NOT NULL
        CHECK (
            processing_status IN (
                'PROCESSED',
                'HISTORICAL'
            )
        ),

    is_simulation boolean NOT NULL
        DEFAULT true
        CHECK (is_simulation = true)

);

ALTER TABLE public.simulated_ignite_processed_deposits
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
public.simulated_ignite_processed_deposits
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE
public.simulated_ignite_processed_deposits
TO service_role;


-- ==========================================
-- 2. PREVENT BACKPAY AND CONCURRENT APPROVAL
-- DURING INSTALLATION
-- ==========================================

LOCK TABLE public.deposits
IN SHARE ROW EXCLUSIVE MODE;

INSERT INTO public.simulated_ignite_processed_deposits (
    deposit_id,
    processing_status,
    is_simulation
)
SELECT
    id,
    'HISTORICAL',
    true
FROM public.deposits
WHERE status = 'APPROVED'
  AND is_simulation = true
ON CONFLICT (deposit_id) DO NOTHING;


-- ==========================================
-- 3. IGNITE PROCESSING ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.process_simulated_ignite(
    p_deposit_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$

DECLARE
    v_income record;
    v_result jsonb;
    v_results jsonb := '[]'::jsonb;
    v_event_key text;
    v_processed_id uuid;
    v_skipped integer := 0;

BEGIN

    -- VERIFY DEPOSIT

    PERFORM 1
    FROM public.deposits
    WHERE id = p_deposit_id
      AND status = 'APPROVED'
      AND is_simulation = true
      AND settlement_currency = 'USDT'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Approved simulated deposit not found';
    END IF;


    -- PREVENT DUPLICATE PROCESSING

    INSERT INTO
    public.simulated_ignite_processed_deposits (
        deposit_id,
        processing_status,
        is_simulation
    )
    VALUES (
        p_deposit_id,
        'PROCESSED',
        true
    )
    ON CONFLICT (deposit_id) DO NOTHING
    RETURNING deposit_id INTO v_processed_id;

    IF v_processed_id IS NULL THEN

        RETURN jsonb_build_object(
            'success', true,
            'duplicate', true,
            'deposit_id', p_deposit_id,
            'is_simulation', true
        );

    END IF;


    -- PROCESS IGNITE INCOME

    FOR v_income IN

        SELECT *
        FROM public.preview_simulated_ignite(
            p_deposit_id
        )
        ORDER BY receiver_id

    LOOP

        v_event_key :=
            'IGNITE:'
            || p_deposit_id::text
            || ':'
            || v_income.receiver_id::text;

        IF v_income.eligible IS TRUE
           AND v_income.calculated_income > 0 THEN

            v_result :=
                public.credit_simulated_income(
                    v_income.receiver_id,
                    'IGNITE',
                    v_event_key,
                    v_income.calculated_income
                );

            v_results :=
                v_results
                || jsonb_build_array(v_result);

        ELSE

            v_skipped := v_skipped + 1;

        END IF;

    END LOOP;


    -- RETURN PROCESSING RESULT

    RETURN jsonb_build_object(
        'success', true,
        'duplicate', false,
        'deposit_id', p_deposit_id,
        'skipped_receivers', v_skipped,
        'results', v_results,
        'is_simulation', true
    );

END;

$function$;

REVOKE ALL ON FUNCTION
public.process_simulated_ignite(uuid)
FROM PUBLIC, anon, authenticated, service_role;


-- ==========================================
-- 4. AUTOMATIC DEPOSIT APPROVAL TRIGGER
-- ==========================================

CREATE OR REPLACE FUNCTION
public.trigger_simulated_ignite()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$

BEGIN

    IF OLD.status = 'PENDING'
       AND NEW.status = 'APPROVED'
       AND NEW.is_simulation = true
       AND NEW.settlement_currency = 'USDT'
    THEN

        PERFORM public.process_simulated_ignite(
            NEW.id
        );

    END IF;

    RETURN NEW;

END;

$function$;

REVOKE ALL ON FUNCTION
public.trigger_simulated_ignite()
FROM PUBLIC, anon, authenticated, service_role;


-- ==========================================
-- 5. ACTIVATE AUTOMATIC IGNITE
-- ==========================================

DROP TRIGGER IF EXISTS
trg_simulated_ignite_approval
ON public.deposits;

CREATE TRIGGER trg_simulated_ignite_approval

AFTER UPDATE OF status
ON public.deposits

FOR EACH ROW

WHEN (
    OLD.status = 'PENDING'
    AND NEW.status = 'APPROVED'
    AND NEW.is_simulation = true
)

EXECUTE FUNCTION
public.trigger_simulated_ignite();


NOTIFY pgrst, 'reload schema';

COMMIT;