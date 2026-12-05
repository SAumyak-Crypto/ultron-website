BEGIN;

ALTER TABLE public.deposits

ADD CONSTRAINT chk_ultron_deposit_whole_number

CHECK (
    amount >= 5
    AND amount <= 9999999999999999
    AND amount = TRUNC(amount)
);

COMMIT;