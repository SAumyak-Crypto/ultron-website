BEGIN;

ALTER TABLE public.deposits
ADD CONSTRAINT unique_deposit_wallet_address
UNIQUE (wallet_address);

COMMIT;