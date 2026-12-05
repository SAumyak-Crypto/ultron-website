BEGIN;

CREATE INDEX IF NOT EXISTS
idx_ultron_simulated_team_business
ON public.deposits (user_id)
WHERE status = 'APPROVED'
AND is_simulation = true
AND settlement_currency = 'USDT';


CREATE OR REPLACE FUNCTION
public.get_simulated_team_business(
    p_member_id text
)

RETURNS TABLE (
    network_level integer,
    total_members bigint,
    approved_deposits bigint,
    simulated_business numeric
)

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $$

    WITH network AS (

        SELECT
            p.id AS user_id,
            n.network_level

        FROM public.get_member_network(
            p_member_id
        ) n

        JOIN public.profile p
            ON p.member_id = n.member_id

    ),

    member_business AS (

        SELECT
            n.user_id,
            n.network_level,

            COUNT(d.id) AS deposit_count,

            COALESCE(
                SUM(d.converted_amount),
                0
            ) AS business_amount

        FROM network n

        LEFT JOIN public.deposits d

            ON d.user_id = n.user_id

            AND d.status = 'APPROVED'

            AND d.is_simulation = true

            AND d.settlement_currency = 'USDT'

        GROUP BY
            n.user_id,
            n.network_level

    )

    SELECT
        l.level,

        COUNT(m.user_id),

        COALESCE(
            SUM(m.deposit_count),
            0
        )::bigint,

        COALESCE(
            SUM(m.business_amount),
            0
        )

    FROM generate_series(1, 5) AS l(level)

    LEFT JOIN member_business m
        ON m.network_level = l.level

    GROUP BY l.level

    ORDER BY l.level;

$$;


REVOKE ALL ON FUNCTION
public.get_simulated_team_business(text)
FROM PUBLIC, anon, authenticated, service_role;


GRANT EXECUTE ON FUNCTION
public.get_simulated_team_business(text)
TO service_role;


NOTIFY pgrst, 'reload schema';

COMMIT;