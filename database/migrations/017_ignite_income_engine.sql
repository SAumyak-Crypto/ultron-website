BEGIN;

CREATE OR REPLACE FUNCTION public.preview_simulated_ignite(
    p_deposit_id uuid
)
RETURNS TABLE (
    receiver_id uuid,
    network_level integer,
    income_rate numeric,
    calculated_income numeric,
    eligible boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$

WITH RECURSIVE

source_deposit AS (
    SELECT
        d.id,
        d.user_id,
        d.converted_amount
    FROM public.deposits d
    WHERE d.id = p_deposit_id
      AND d.status = 'APPROVED'
      AND d.is_simulation = true
      AND d.settlement_currency = 'USDT'
),

upline AS (

    SELECT
        sponsor.id AS receiver_id,
        sponsor.referral_id,
        1 AS network_level,
        ARRAY[member.id, sponsor.id] AS path

    FROM source_deposit d

    JOIN public.profile member
        ON member.id = d.user_id

    JOIN public.profile sponsor
        ON sponsor.member_id = member.referral_id

    WHERE sponsor.id <> member.id

    UNION ALL

    SELECT
        sponsor.id,
        sponsor.referral_id,
        u.network_level + 1,
        u.path || sponsor.id

    FROM upline u

    JOIN public.profile sponsor
        ON sponsor.member_id = u.referral_id

    WHERE u.network_level < 5
      AND NOT (sponsor.id = ANY(u.path))

),

rates AS (
    SELECT *
    FROM (
        VALUES
            (1, 2.0::numeric),
            (2, 1.0::numeric),
            (3, 1.0::numeric),
            (4, 0.5::numeric),
            (5, 0.5::numeric)
    ) AS r(level_number, rate)
)

SELECT
    u.receiver_id,
    u.network_level,
    r.rate,

    trunc(
        d.converted_amount * r.rate / 100,
        8
    ),

    (
        p.status = 'ACTIVE'
        AND c.total_deposit >= 50
    ) AS eligible

FROM upline u

JOIN rates r
    ON r.level_number = u.network_level

JOIN public.profile p
    ON p.id = u.receiver_id

CROSS JOIN source_deposit d

CROSS JOIN LATERAL
    public.get_simulated_income_cap(
        u.receiver_id
    ) c

ORDER BY u.network_level;

$function$;

REVOKE ALL ON FUNCTION
public.preview_simulated_ignite(uuid)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.preview_simulated_ignite(uuid)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;