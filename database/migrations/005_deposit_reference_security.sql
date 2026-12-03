BEGIN;

-- ULTRON V15 - SIMULATION REFERENCE SECURITY

ALTER TABLE public.deposits
DROP CONSTRAINT deposits_wallet_address_check;

ALTER TABLE public.deposits
DROP CONSTRAINT deposits_transaction_hash_check;

ALTER TABLE public.deposits
ADD CONSTRAINT deposits_wallet_address_check
CHECK (
    wallet_address ~ '^sim-wallet-[0-9a-f]{40}$'
);

ALTER TABLE public.deposits
ADD CONSTRAINT deposits_transaction_hash_check
CHECK (
    transaction_hash ~ '^sim-tx-[0-9a-f]{64}$'
);

COMMIT;