BEGIN;

CREATE OR REPLACE FUNCTION public.get_simulated_team_business_snapshot(
    p_member_id text
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$

WITH business AS MATERIALIZED (

    SELECT *
    FROM public.get_simulated_team_business(p_member_id)

)

SELECT jsonb_build_object(

    'levels', (
        SELECT jsonb_agg(
            jsonb_build_object(
                'network_level', b.network_level,
                'total_members', b.total_members,
                'approved_deposits', b.approved_deposits,
                'simulated_business', b.simulated_business::text
            )
            ORDER BY b.network_level
        )
        FROM business b
    ),

    'direct_business',
    COALESCE(
        SUM(simulated_business)
        FILTER (WHERE network_level = 1),
        0
    )::text,

    'total_team_business',
    COALESCE(SUM(simulated_business), 0)::text,

    'lifetime_team_business',
    COALESCE(SUM(simulated_business), 0)::text

)

FROM business;

$$;

REVOKE ALL ON FUNCTION
public.get_simulated_team_business_snapshot(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_team_business_snapshot(text)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;