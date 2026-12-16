BEGIN;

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

BEGIN

    -- VERIFY APPROVED SIMULATED DEPOSIT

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

    -- PROCESS ELIGIBLE UPLINES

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

        END IF;

    END LOOP;

    RETURN jsonb_build_object(
        'success', true,
        'deposit_id', p_deposit_id,
        'results', v_results,
        'is_simulation', true
    );

END;

$function$;

REVOKE ALL ON FUNCTION
public.process_simulated_ignite(uuid)
FROM PUBLIC, anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;