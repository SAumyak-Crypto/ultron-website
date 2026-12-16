BEGIN;

CREATE OR REPLACE FUNCTION public.get_simulated_income_cap(
    p_user_id uuid
)
RETURNS TABLE (
    total_deposit numeric,
    maximum_income numeric,
    lifetime_income numeric,
    remaining_income numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$

WITH deposits AS (

    SELECT COALESCE(
        SUM(d.converted_amount), 0
    ) AS total

    FROM public.deposits d

    WHERE d.user_id = p_user_id
      AND d.status = 'APPROVED'
      AND d.is_simulation = true
      AND d.settlement_currency = 'USDT'

),

earnings AS (

    SELECT COALESCE(
        SUM(t.amount), 0
    ) AS total

    FROM public.wallet_transactions t

    JOIN public.member_wallets w
        ON w.id = t.wallet_id

    WHERE w.user_id = p_user_id

      AND w.wallet_type::text IN (
          'IGNITE',
          'INFINITY',
          'PULSE',
          'SYNERGY',
          'PRESTIGE'
      )

      AND t.transaction_type = 'CREDIT'
      AND t.is_simulation = true
      AND w.is_simulation = true
      AND w.currency = 'USDT'

)

SELECT
    d.total,

    d.total * 2.5,

    e.total,

    GREATEST(
        (d.total * 2.5) - e.total,
        0
    )

FROM deposits d
CROSS JOIN earnings e;

$$;

REVOKE ALL ON FUNCTION
public.get_simulated_income_cap(uuid)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_income_cap(uuid)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;