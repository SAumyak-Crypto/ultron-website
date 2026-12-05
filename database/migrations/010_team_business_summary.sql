BEGIN;

CREATE OR REPLACE FUNCTION
public.get_simulated_team_business_summary(
    p_member_id text
)

RETURNS TABLE (
    direct_business text,
    total_team_business text,
    lifetime_team_business text
)

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $$

    SELECT

        COALESCE(
            SUM(b.simulated_business)
            FILTER (
                WHERE b.network_level = 1
            ),
            0
        )::text,

        COALESCE(
            SUM(b.simulated_business),
            0
        )::text,

        COALESCE(
            SUM(b.simulated_business),
            0
        )::text

    FROM public.get_simulated_team_business(
        p_member_id
    ) b;

$$;


REVOKE ALL ON FUNCTION
public.get_simulated_team_business_summary(text)
FROM PUBLIC, anon, authenticated, service_role;


GRANT EXECUTE ON FUNCTION
public.get_simulated_team_business_summary(text)
TO service_role;


NOTIFY pgrst, 'reload schema';

COMMIT;