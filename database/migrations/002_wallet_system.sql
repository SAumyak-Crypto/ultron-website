BEGIN;

-- ==========================================
-- ULTRON V14 - WALLET SYSTEM
-- SIMULATION ONLY - NO REAL FUNDS
-- ==========================================

-- 1. WALLET TYPES

CREATE TYPE public.wallet_type AS ENUM (
    'DEPOSIT',
    'IGNITE',
    'INFINITY',
    'PULSE',
    'SYNERGY',
    'PRESTIGE',
    'WITHDRAWAL'
);

-- 2. MEMBER WALLETS

CREATE TABLE public.member_wallets (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id uuid NOT NULL
        REFERENCES public.profile(id)
        ON DELETE RESTRICT,

    wallet_type public.wallet_type NOT NULL,

    balance numeric(24,8) NOT NULL DEFAULT 0
        CHECK (balance >= 0),

    locked_balance numeric(24,8) NOT NULL DEFAULT 0
        CHECK (locked_balance >= 0),

    currency text NOT NULL DEFAULT 'USDT'
        CHECK (currency = 'USDT'),

    is_simulation boolean NOT NULL DEFAULT true
        CHECK (is_simulation = true),

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT unique_member_wallet
        UNIQUE (user_id, wallet_type),

    CONSTRAINT valid_locked_balance
        CHECK (locked_balance <= balance)
);

-- 3. WALLET TRANSACTION LEDGER

CREATE TABLE public.wallet_transactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    wallet_id uuid NOT NULL
        REFERENCES public.member_wallets(id)
        ON DELETE RESTRICT,

    transaction_type text NOT NULL
        CHECK (transaction_type IN ('CREDIT', 'DEBIT')),

    amount numeric(24,8) NOT NULL
        CHECK (amount > 0),

    balance_before numeric(24,8) NOT NULL
        CHECK (balance_before >= 0),

    balance_after numeric(24,8) NOT NULL
        CHECK (balance_after >= 0),

    reference_type text NOT NULL,

    reference_id text NOT NULL,

    idempotency_key text NOT NULL UNIQUE,

    description text,

    is_simulation boolean NOT NULL DEFAULT true
        CHECK (is_simulation = true),

    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT valid_transaction_balance
        CHECK (
            (transaction_type = 'CREDIT'
                AND balance_after = balance_before + amount)
            OR
            (transaction_type = 'DEBIT'
                AND balance_after = balance_before - amount)
        )
);

-- 4. INDEXES

CREATE INDEX idx_wallet_transactions_wallet
    ON public.wallet_transactions(wallet_id, created_at DESC);

CREATE INDEX idx_wallet_transactions_reference
    ON public.wallet_transactions(reference_type, reference_id);

-- 5. AUTOMATIC WALLET CREATION

CREATE FUNCTION public.create_member_wallets()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    INSERT INTO public.member_wallets (
        user_id,
        wallet_type
    )
    SELECT
        NEW.id,
        wallet_kind
    FROM pg_catalog.unnest(
        pg_catalog.enum_range(NULL::public.wallet_type)
    ) AS w(wallet_kind)
    ON CONFLICT (user_id, wallet_type)
    DO NOTHING;

    RETURN NEW;

END;
$$;

-- 6. REGISTRATION TRIGGER

CREATE TRIGGER trg_create_member_wallets
AFTER INSERT ON public.profile
FOR EACH ROW
EXECUTE FUNCTION public.create_member_wallets();

-- 7. EXISTING MEMBER WALLETS

INSERT INTO public.member_wallets (
    user_id,
    wallet_type
)
SELECT
    p.id,
    w.wallet_kind
FROM public.profile p
CROSS JOIN pg_catalog.unnest(
    pg_catalog.enum_range(NULL::public.wallet_type)
) AS w(wallet_kind)
ON CONFLICT (user_id, wallet_type)
DO NOTHING;

-- 8. UPDATED AT TRIGGER

CREATE TRIGGER trg_wallet_updated_at
BEFORE UPDATE ON public.member_wallets
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- 9. ROW LEVEL SECURITY

ALTER TABLE public.member_wallets
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.wallet_transactions
ENABLE ROW LEVEL SECURITY;

-- 10. ACCESS CONTROL

REVOKE ALL ON public.member_wallets
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON public.wallet_transactions
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON public.member_wallets
TO service_role;

GRANT SELECT ON public.wallet_transactions
TO service_role;

REVOKE ALL ON FUNCTION public.create_member_wallets()
FROM PUBLIC, anon, authenticated, service_role;

COMMIT;