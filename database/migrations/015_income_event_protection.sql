BEGIN;

ALTER TABLE public.simulated_income_events

ADD CONSTRAINT chk_simulated_income_event_status

CHECK (

    (
        status = 'CREDITED'
        AND credited_amount = calculated_amount
        AND cancelled_amount = 0
    )

    OR

    (
        status = 'PARTIAL'
        AND credited_amount > 0
        AND credited_amount < calculated_amount
        AND cancelled_amount > 0
    )

    OR

    (
        status IN ('CAP_REACHED', 'BLOCKED')
        AND credited_amount = 0
        AND cancelled_amount = calculated_amount
    )

);

COMMIT;