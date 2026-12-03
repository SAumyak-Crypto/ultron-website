BEGIN;

-- ==========================================
-- ULTRON V15 - MULTI CURRENCY DEPOSIT
-- USDT + UTR
-- FIXED CONVERSION RATE 1:1
-- SIMULATION ONLY - NO REAL FUNDS
-- ==========================================

-- REMOVE OLD CURRENCY CONSTRAINT

ALTER TABLE public.deposits
DROP CONSTRAINT deposits_currency_check;

-- SUPPORTED CRYPTOCURRENCIES

ALTER TABLE public.deposits
ADD CONSTRAINT deposits_currency_check
CHECK (
    currency IN ('USDT', 'UTR')
);

-- FIXED CONVERSION RATE

ALTER TABLE public.deposits
ADD COLUMN conversion_rate numeric(18,8)
NOT NULL DEFAULT 1
CHECK (conversion_rate = 1);

-- AUTOMATIC USDT CONVERSION

ALTER TABLE public.deposits
ADD COLUMN converted_amount numeric(24,8)
GENERATED ALWAYS AS (
    amount * conversion_rate
) STORED;

-- SETTLEMENT CURRENCY

ALTER TABLE public.deposits
ADD COLUMN settlement_currency text
NOT NULL DEFAULT 'USDT'
CHECK (settlement_currency = 'USDT');

-- MINIMUM CONVERTED DEPOSIT

ALTER TABLE public.deposits
ADD CONSTRAINT valid_converted_deposit
CHECK (
    converted_amount >= 5
    AND converted_amount <> 'NaN'::numeric
);

-- CURRENCY INDEX

CREATE INDEX idx_deposits_currency
ON public.deposits (
    currency,
    created_at DESC
);

COMMIT;