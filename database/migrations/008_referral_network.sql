BEGIN;

-- Referral lookup index
CREATE INDEX IF NOT EXISTS idx_ultron_profile_referral
ON public.profile (referral_id);

-- Protect existing referral relationships
CREATE OR REPLACE FUNCTION public.protect_referral_network()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    IF TG_OP = 'UPDATE' THEN

        IF NEW.member_id IS DISTINCT FROM OLD.member_id THEN
            RAISE EXCEPTION 'Member ID cannot be changed';
        END IF;

        IF NEW.referral_id IS DISTINCT FROM OLD.referral_id THEN
            RAISE EXCEPTION 'Referral ID cannot be changed';
        END IF;

        RETURN NEW;

    END IF;

    IF NEW.referral_id IS NULL THEN
        RAISE EXCEPTION 'Referral ID is required';
    END IF;

    IF NEW.referral_id = NEW.member_id THEN
        RAISE EXCEPTION 'Self referral is not allowed';
    END IF;

    PERFORM 1
    FROM public.profile
    WHERE member_id = NEW.referral_id
      AND status = 'ACTIVE'
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid or inactive referrer';
    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER trg_protect_referral_network
BEFORE INSERT OR UPDATE OF member_id, referral_id
ON public.profile
FOR EACH ROW
EXECUTE FUNCTION public.protect_referral_network();

REVOKE ALL
ON FUNCTION public.protect_referral_network()
FROM PUBLIC, anon, authenticated, service_role;

COMMIT;
-- ULTRON V17 - Referral Network Engine

BEGIN;

CREATE OR REPLACE FUNCTION public.get_member_network(
    p_member_id text
)
RETURNS TABLE (
    member_id text,
    full_name text,
    referral_id text,
    status text,
    network_level integer,
    created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$

    WITH RECURSIVE network AS (

        SELECT
            p.member_id,
            p.full_name,
            p.referral_id,
            p.status,
            1 AS network_level,
            p.created_at,
            ARRAY[p_member_id, p.member_id] AS path
        FROM public.profile p
        WHERE p.referral_id = p_member_id
          AND p.member_id <> p_member_id

        UNION ALL

        SELECT
            p.member_id,
            p.full_name,
            p.referral_id,
            p.status,
            n.network_level + 1,
            p.created_at,
            n.path || p.member_id
        FROM public.profile p
        JOIN network n
            ON p.referral_id = n.member_id
        WHERE n.network_level < 5
          AND NOT (p.member_id = ANY(n.path))

    )

    SELECT
        n.member_id,
        n.full_name,
        n.referral_id,
        n.status,
        n.network_level,
        n.created_at
    FROM network n
    ORDER BY
        n.network_level,
        n.created_at,
        n.member_id;

$$;

REVOKE ALL
ON FUNCTION public.get_member_network(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.get_member_network(text)
TO service_role;

COMMIT;