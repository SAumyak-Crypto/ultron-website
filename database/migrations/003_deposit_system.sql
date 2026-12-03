BEGIN;

-- ==========================================
-- ULTRON V15 - DEPOSIT SYSTEM
-- SIMULATION ONLY - NO REAL FUNDS
-- ==========================================

CREATE TABLE public.deposits (

    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    user_id uuid NOT NULL
        REFERENCES public.profile(id)
        ON DELETE RESTRICT,

    amount numeric(24,8) NOT NULL
        CHECK (
            amount >= 5
            AND amount <> 'NaN'::numeric
        ),

    currency text NOT NULL
        DEFAULT 'USDT'
        CHECK (currency = 'USDT'),

    network text NOT NULL
        DEFAULT 'BEP20'
        CHECK (network = 'BEP20'),

    wallet_address text NOT NULL
        CHECK (
            wallet_address ~ '^0x[0-9a-f]{40}$'
        ),

    transaction_hash text NOT NULL UNIQUE
        CHECK (
            transaction_hash ~ '^0x[0-9a-f]{64}$'
        ),

    status text NOT NULL
        DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'APPROVED',
                'REJECTED'
            )
        ),

    is_simulation boolean NOT NULL
        DEFAULT true
        CHECK (is_simulation = true),

    reviewed_by uuid
        REFERENCES public.admin_users(id)
        ON DELETE RESTRICT,

    reviewed_at timestamptz,

    rejection_reason text,

    created_at timestamptz NOT NULL
        DEFAULT now(),

    updated_at timestamptz NOT NULL
        DEFAULT now(),

    CONSTRAINT valid_deposit_review
        CHECK (
            (
                status = 'PENDING'
                AND reviewed_by IS NULL
                AND reviewed_at IS NULL
                AND rejection_reason IS NULL
            )
            OR
            (
                status = 'APPROVED'
                AND reviewed_by IS NOT NULL
                AND reviewed_at IS NOT NULL
                AND rejection_reason IS NULL
            )
            OR
            (
                status = 'REJECTED'
                AND reviewed_by IS NOT NULL
                AND reviewed_at IS NOT NULL
                AND rejection_reason IS NOT NULL
                AND length(trim(rejection_reason)) > 0
            )
        )

);

-- INDEXES

CREATE INDEX idx_deposits_user
    ON public.deposits (
        user_id,
        created_at DESC
    );

CREATE INDEX idx_deposits_status
    ON public.deposits (
        status,
        created_at DESC
    );

-- AUTOMATIC TIMESTAMP UPDATE

CREATE TRIGGER trg_deposit_updated_at
    BEFORE UPDATE ON public.deposits
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- DATABASE SECURITY

ALTER TABLE public.deposits
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.deposits
    FROM PUBLIC,
         anon,
         authenticated,
         service_role;

GRANT SELECT, INSERT
    ON public.deposits
    TO service_role;

COMMIT;