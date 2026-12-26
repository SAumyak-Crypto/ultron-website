BEGIN;

-- ==========================================
-- ULTRON RANK & ACHIEVEMENT ENGINE
-- 1. RANK MASTER TABLE
-- ==========================================

CREATE TABLE public.sim_rank_targets (

    rank_no smallint PRIMARY KEY
        CHECK (rank_no BETWEEN 1 AND 10),

    target numeric(24,8) NOT NULL UNIQUE
        CHECK (target > 0),

    prestige_reward numeric(24,8)
        GENERATED ALWAYS AS (
            target * 0.005
        ) STORED

);

-- ==========================================
-- 2. RANK BUSINESS TARGETS
-- ==========================================

INSERT INTO public.sim_rank_targets (
    rank_no,
    target
)
VALUES
    (1, 2000),
    (2, 5000),
    (3, 10000),
    (4, 20000),
    (5, 50000),
    (6, 100000),
    (7, 250000),
    (8, 500000),
    (9, 1000000),
    (10, 5000000);

-- ==========================================
-- 3. RANK TABLE SECURITY
-- ==========================================

ALTER TABLE public.sim_rank_targets
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
public.sim_rank_targets
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE
public.sim_rank_targets
TO service_role;

-- ==========================================
-- 4. RANK ACHIEVEMENT HISTORY
-- ==========================================

CREATE TABLE public.sim_rank_history (

    user_id uuid NOT NULL
        REFERENCES public.profile(id)
        ON DELETE RESTRICT,

    rank_no smallint NOT NULL
        REFERENCES public.sim_rank_targets(rank_no)
        ON DELETE RESTRICT,

    recorded_at timestamptz NOT NULL
        DEFAULT clock_timestamp(),

    source_deposit uuid
        REFERENCES public.deposits(id)
        ON DELETE RESTRICT,

    event_id uuid UNIQUE
        REFERENCES public.simulated_income_events(id)
        ON DELETE RESTRICT,

    outcome text NOT NULL
        CHECK (
            outcome IN (
                'HISTORICAL',
                'CREDITED',
                'PARTIAL',
                'CAP_REACHED',
                'BLOCKED'
            )
        ),

    credited numeric(24,8) NOT NULL
        DEFAULT 0
        CHECK (credited >= 0),

    PRIMARY KEY (user_id, rank_no),

    CHECK (
        (
            outcome = 'HISTORICAL'
            AND source_deposit IS NULL
            AND event_id IS NULL
            AND credited = 0
        )
        OR
        (
            outcome <> 'HISTORICAL'
            AND source_deposit IS NOT NULL
            AND event_id IS NOT NULL
        )
    )

);

-- ==========================================
-- 5. RANK HISTORY SECURITY
-- ==========================================

ALTER TABLE public.sim_rank_history
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
public.sim_rank_history
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE
public.sim_rank_history
TO service_role;

-- ==========================================
-- 6. RANK HISTORY INDEX
-- ==========================================

CREATE INDEX idx_sim_rank_history_date
ON public.sim_rank_history (
    recorded_at DESC
);

CREATE INDEX idx_sim_rank_history_rank
ON public.sim_rank_history (
    rank_no,
    recorded_at DESC
);

-- ==========================================
-- 7. INDIVIDUAL LEG BUSINESS ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_rank_leg_business(
    p_user_id uuid
)

RETURNS TABLE (
    leg_user_id uuid,
    leg_member_id text,
    total_members bigint,
    approved_deposits bigint,
    leg_business numeric
)

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH RECURSIVE network AS (

        -- DIRECT MEMBERS - LEVEL 1

        SELECT
            child.id AS user_id,
            child.member_id,
            child.id AS leg_id,
            child.member_id AS direct_member_id,
            1 AS network_level,

            ARRAY[
                parent.id,
                child.id
            ] AS path

        FROM public.profile parent

        JOIN public.profile child
            ON child.referral_id = parent.member_id

        WHERE parent.id = p_user_id
          AND child.id <> parent.id

        UNION ALL

        -- DOWNLINE MEMBERS - LEVEL 2 TO 5

        SELECT
            child.id,
            child.member_id,
            n.leg_id,
            n.direct_member_id,
            n.network_level + 1,
            n.path || child.id

        FROM network n

        JOIN public.profile child
            ON child.referral_id = n.member_id

        WHERE n.network_level < 5

          AND NOT (
              child.id = ANY(n.path)
          )

    ),

    member_business AS (

        SELECT
            n.user_id,
            n.leg_id,
            n.direct_member_id,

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
            n.leg_id,
            n.direct_member_id

    )

    SELECT
        m.leg_id,

        m.direct_member_id::text,

        COUNT(m.user_id),

        COALESCE(
            SUM(m.deposit_count),
            0
        )::bigint,

        COALESCE(
            SUM(m.business_amount),
            0
        )

    FROM member_business m

    GROUP BY
        m.leg_id,
        m.direct_member_id

    ORDER BY
        SUM(m.business_amount) DESC,
        m.leg_id;

$function$;

-- ==========================================
-- 8. LEG BUSINESS FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_rank_leg_business(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 9. RANK BUSINESS QUALIFICATION ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_rank_qualification(
    p_user_id uuid
)

RETURNS TABLE (
    total_business_legs bigint,
    total_team_business numeric,
    strongest_leg_business numeric,
    other_legs_business numeric,
    qualified_business numeric,
    minimum_legs_completed boolean
)

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH active_legs AS (

        SELECT
            l.leg_user_id,
            l.leg_business

        FROM public.get_simulated_rank_leg_business(
            p_user_id
        ) l

        WHERE l.leg_business > 0

    ),

    business_summary AS (

        SELECT

            COUNT(*) AS business_legs,

            COALESCE(
                SUM(a.leg_business),
                0
            ) AS total_business,

            COALESCE(
                MAX(a.leg_business),
                0
            ) AS strongest_business

        FROM active_legs a

    ),

    matching_business AS (

        SELECT

            b.business_legs,

            b.total_business,

            b.strongest_business,

            (
                b.total_business
                - b.strongest_business
            ) AS remaining_business

        FROM business_summary b

    )

    SELECT

        m.business_legs,

        m.total_business,

        m.strongest_business,

        m.remaining_business,

        CASE

            WHEN m.business_legs >= 3 THEN

                LEAST(
                    m.strongest_business,
                    m.remaining_business
                ) * 2

            ELSE 0::numeric

        END AS qualified_business,

        (
            m.business_legs >= 3
        ) AS minimum_legs_completed

    FROM matching_business m;

$function$;

-- ==========================================
-- 10. QUALIFICATION FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_rank_qualification(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 11. RANK PROGRESS CALCULATION ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_rank_progress(
    p_user_id uuid
)

RETURNS TABLE (
    current_rank integer,
    current_rank_target numeric,
    current_rank_reward numeric,
    next_rank integer,
    next_rank_target numeric,
    next_rank_reward numeric,
    total_business_legs bigint,
    total_team_business numeric,
    strongest_leg_business numeric,
    other_legs_business numeric,
    qualified_business numeric,
    remaining_business numeric,
    strongest_leg_required numeric,
    other_legs_required numeric,
    progress_percentage numeric,
    minimum_legs_completed boolean,
    maximum_rank_achieved boolean
)

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH qualification AS MATERIALIZED (

        SELECT *

        FROM public.get_simulated_rank_qualification(
            p_user_id
        )

    ),

    achieved_rank AS (

        SELECT

            COALESCE(
                MAX(t.rank_no),
                0
            )::integer AS achieved_rank_no

        FROM public.sim_rank_targets t

        CROSS JOIN qualification q

        WHERE t.target <= q.qualified_business

          AND q.minimum_legs_completed = true

    )

    SELECT

        a.achieved_rank_no,

        COALESCE(
            c.target,
            0
        ),

        COALESCE(
            c.prestige_reward,
            0
        ),

        n.rank_no::integer,

        n.target,

        n.prestige_reward,

        q.total_business_legs,

        q.total_team_business,

        q.strongest_leg_business,

        q.other_legs_business,

        q.qualified_business,

        CASE

            WHEN n.rank_no IS NULL
                THEN 0::numeric

            ELSE GREATEST(
                n.target - q.qualified_business,
                0
            )

        END,

        CASE

            WHEN n.rank_no IS NULL
                THEN 0::numeric

            ELSE GREATEST(
                (n.target / 2)
                - q.strongest_leg_business,
                0
            )

        END,

        CASE

            WHEN n.rank_no IS NULL
                THEN 0::numeric

            ELSE GREATEST(
                (n.target / 2)
                - q.other_legs_business,
                0
            )

        END,

        CASE

            WHEN n.rank_no IS NULL
                THEN 100::numeric

            ELSE LEAST(
                100::numeric,

                TRUNC(
                    (
                        q.qualified_business
                        / n.target
                    ) * 100,
                    2
                )
            )

        END,

        q.minimum_legs_completed,

        (
            a.achieved_rank_no = 10
        )

    FROM qualification q

    CROSS JOIN achieved_rank a

    LEFT JOIN public.sim_rank_targets c

        ON c.rank_no = a.achieved_rank_no

    LEFT JOIN public.sim_rank_targets n

        ON n.rank_no = a.achieved_rank_no + 1;

$function$;

-- ==========================================
-- 12. RANK PROGRESS FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_rank_progress(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 13. PRESTIGE INCOME PROCESSING ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.process_simulated_rank_achievement(
    p_user_id uuid,
    p_deposit_id uuid
)

RETURNS jsonb

LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''

AS $function$

DECLARE

    v_progress record;

    v_rank record;

    v_event_key text;

    v_result jsonb;

    v_results jsonb := '[]'::jsonb;

    v_achieved_count integer := 0;

BEGIN

    -- VALIDATE INPUT

    IF p_user_id IS NULL THEN

        RAISE EXCEPTION
            'Member ID required';

    END IF;

    IF p_deposit_id IS NULL THEN

        RAISE EXCEPTION
            'Deposit ID required';

    END IF;

    -- VERIFY APPROVED DEPOSIT

    PERFORM 1

    FROM public.deposits

    WHERE id = p_deposit_id

      AND status = 'APPROVED'

      AND is_simulation = true

      AND settlement_currency = 'USDT';

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Approved simulated deposit not found';

    END IF;

    -- SERIALIZE MEMBER INCOME PROCESSING

    PERFORM pg_advisory_xact_lock(

        hashtextextended(
            'ULTRON_SIM_INCOME:'
            || p_user_id::text,
            0
        )

    );

    -- GET CURRENT RANK QUALIFICATION

    SELECT *

    INTO v_progress

    FROM public.get_simulated_rank_progress(
        p_user_id
    );

    -- CHECK MINIMUM BUSINESS LEGS

    IF v_progress.minimum_legs_completed
       IS NOT TRUE THEN

        RETURN jsonb_build_object(
            'success', true,
            'qualified', false,
            'reason', 'MINIMUM_LEGS_REQUIRED',
            'is_simulation', true
        );

    END IF;

    -- CHECK RANK ELIGIBILITY

    IF v_progress.current_rank < 1 THEN

        RETURN jsonb_build_object(
            'success', true,
            'qualified', false,
            'reason', 'TARGET_NOT_REACHED',
            'is_simulation', true
        );

    END IF;

    -- PROCESS NEWLY ACHIEVED RANKS

    FOR v_rank IN

        SELECT
            t.rank_no,
            t.target,
            t.prestige_reward

        FROM public.sim_rank_targets t

        WHERE t.rank_no
              <= v_progress.current_rank

          AND NOT EXISTS (

              SELECT 1

              FROM public.sim_rank_history h

              WHERE h.user_id = p_user_id

                AND h.rank_no = t.rank_no

          )

        ORDER BY t.rank_no ASC

    LOOP

        -- UNIQUE PRESTIGE EVENT KEY

        v_event_key :=

            'PRESTIGE:RANK:'

            || p_user_id::text

            || ':'

            || v_rank.rank_no::text;

        -- CREDIT PRESTIGE INCOME

        v_result :=

            public.credit_simulated_income(

                p_user_id,

                'PRESTIGE',

                v_event_key,

                v_rank.prestige_reward

            );

        -- VERIFY PROCESSING RESULT

        IF v_result IS NULL

           OR (v_result ->> 'success')::boolean
              IS NOT TRUE THEN

            RAISE EXCEPTION
                'Prestige income processing failed';

        END IF;

        -- SAVE RANK ACHIEVEMENT HISTORY

        INSERT INTO public.sim_rank_history (

            user_id,

            rank_no,

            source_deposit,

            event_id,

            outcome,

            credited

        )

        VALUES (

            p_user_id,

            v_rank.rank_no,

            p_deposit_id,

            (v_result ->> 'event_id')::uuid,

            v_result ->> 'status',

            (v_result ->> 'credited_amount')::numeric

        );

        -- BUILD ACHIEVEMENT RESULT

        v_results :=

            v_results ||

            jsonb_build_array(

                jsonb_build_object(

                    'rank_no',
                    v_rank.rank_no,

                    'rank_target',
                    v_rank.target::text,

                    'prestige_reward',
                    v_rank.prestige_reward::text,

                    'credited_amount',
                    v_result ->> 'credited_amount',

                    'status',
                    v_result ->> 'status'

                )

            );

        v_achieved_count :=
            v_achieved_count + 1;

    END LOOP;

    -- RETURN FINAL RESULT

    RETURN jsonb_build_object(

        'success', true,

        'qualified', true,

        'current_rank',
        v_progress.current_rank,

        'new_achievements',
        v_achieved_count,

        'results',
        v_results,

        'is_simulation', true

    );

END;

$function$;

-- ==========================================
-- 14. PRESTIGE PROCESSING SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.process_simulated_rank_achievement(
    uuid,
    uuid
)
FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 15. AUTOMATIC UPLINE RANK CHECKING
-- ==========================================

CREATE OR REPLACE FUNCTION
public.trigger_simulated_rank_achievement()

RETURNS trigger

LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''

AS $function$

DECLARE

    v_upline record;

BEGIN

    -- VERIFY DEPOSIT APPROVAL

    IF OLD.status = 'PENDING'

       AND NEW.status = 'APPROVED'

       AND NEW.is_simulation = true

       AND NEW.settlement_currency = 'USDT'

    THEN

        -- FIND UP TO 5 UPLINE LEVELS

        FOR v_upline IN

            WITH RECURSIVE upline AS (

                -- DEPOSIT OWNER

                SELECT

                    p.id AS user_id,

                    p.member_id,

                    p.referral_id,

                    0 AS network_level,

                    ARRAY[p.id] AS path

                FROM public.profile p

                WHERE p.id = NEW.user_id

                UNION ALL

                -- FIND UPLINE MEMBERS

                SELECT

                    parent.id,

                    parent.member_id,

                    parent.referral_id,

                    u.network_level + 1,

                    u.path || parent.id

                FROM upline u

                JOIN public.profile parent

                    ON parent.member_id
                       = u.referral_id

                WHERE u.network_level < 5

                  AND NOT (
                      parent.id = ANY(u.path)
                  )

            )

            SELECT

                u.user_id,

                u.member_id,

                u.network_level

            FROM upline u

            WHERE u.network_level
                  BETWEEN 1 AND 5

            ORDER BY u.user_id

        LOOP

            -- PROCESS RANK ACHIEVEMENT

            PERFORM
                public.process_simulated_rank_achievement(

                    v_upline.user_id,

                    NEW.id

                );

        END LOOP;

    END IF;

    RETURN NEW;

END;

$function$;

-- ==========================================
-- 16. RANK TRIGGER FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.trigger_simulated_rank_achievement()

FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 17. HISTORICAL RANK PROTECTION
-- ==========================================

SET LOCAL lock_timeout = '5s';

LOCK TABLE public.deposits
IN SHARE ROW EXCLUSIVE MODE;

-- ==========================================
-- 18. FIND EXISTING QUALIFIED MEMBERS
-- ==========================================

WITH RECURSIVE existing_upline AS (

    SELECT DISTINCT

        p.referral_id AS upline_member_id,

        1 AS network_level

    FROM public.deposits d

    JOIN public.profile p
        ON p.id = d.user_id

    WHERE d.status = 'APPROVED'

      AND d.is_simulation = true

      AND d.settlement_currency = 'USDT'

      AND p.referral_id IS NOT NULL

    UNION

    SELECT

        parent.referral_id,

        u.network_level + 1

    FROM existing_upline u

    JOIN public.profile parent

        ON parent.member_id
           = u.upline_member_id

    WHERE u.network_level < 5

      AND parent.referral_id IS NOT NULL

),

existing_members AS (

    SELECT DISTINCT

        p.id AS user_id

    FROM public.profile p

    JOIN existing_upline u

        ON p.member_id
           = u.upline_member_id

),

existing_ranks AS MATERIALIZED (

    SELECT

        m.user_id,

        r.current_rank

    FROM existing_members m

    CROSS JOIN LATERAL

        public.get_simulated_rank_progress(
            m.user_id
        ) r

    WHERE r.current_rank > 0

)

-- ==========================================
-- 19. SAVE HISTORICAL RANK ACHIEVEMENTS
-- ==========================================

INSERT INTO public.sim_rank_history (

    user_id,

    rank_no,

    source_deposit,

    event_id,

    outcome,

    credited

)

SELECT

    e.user_id,

    t.rank_no,

    NULL,

    NULL,

    'HISTORICAL',

    0

FROM existing_ranks e

JOIN public.sim_rank_targets t

    ON t.rank_no <= e.current_rank

ON CONFLICT (
    user_id,
    rank_no
)

DO NOTHING;

-- ==========================================
-- 20. AUTOMATIC RANK TRIGGER ACTIVATION
-- ==========================================

DROP TRIGGER IF EXISTS
trg_simulated_rank_approval
ON public.deposits;

CREATE TRIGGER trg_simulated_rank_approval

AFTER UPDATE OF status
ON public.deposits

FOR EACH ROW

WHEN (

    OLD.status = 'PENDING'

    AND NEW.status = 'APPROVED'

    AND NEW.is_simulation = true

    AND NEW.settlement_currency = 'USDT'

)

EXECUTE FUNCTION
public.trigger_simulated_rank_achievement();

-- ==========================================
-- 21. MEMBER RANK DASHBOARD ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_rank_dashboard(
    p_user_id uuid
)

RETURNS jsonb

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH progress AS MATERIALIZED (

        SELECT *

        FROM public.get_simulated_rank_progress(
            p_user_id
        )

    ),

    member_history AS MATERIALIZED (

        SELECT

            h.rank_no,

            h.recorded_at,

            h.outcome,

            h.credited,

            t.target,

            t.prestige_reward

        FROM public.sim_rank_history h

        JOIN public.sim_rank_targets t

            ON t.rank_no = h.rank_no

        WHERE h.user_id = p_user_id

    ),

    history_summary AS (

        SELECT

            COUNT(*) AS achieved_ranks,

            COALESCE(
                MAX(h.rank_no),
                0
            ) AS highest_rank,

            COALESCE(
                SUM(h.credited),
                0
            ) AS total_prestige_received

        FROM member_history h

    )

    SELECT jsonb_build_object(

        'success',
        true,

        'is_simulation',
        true,

        -- CURRENT RANK

        'current_rank',
        s.highest_rank,

        'current_rank_target',
        COALESCE(c.target, 0)::text,

        'current_rank_reward',
        COALESCE(c.prestige_reward, 0)::text,

        -- NEXT RANK

        'next_rank',
        n.rank_no,

        'next_rank_target',
        n.target::text,

        'next_rank_reward',
        n.prestige_reward::text,

        -- BUSINESS DETAILS

        'total_business_legs',
        p.total_business_legs,

        'total_team_business',
        p.total_team_business::text,

        'strongest_leg_business',
        p.strongest_leg_business::text,

        'other_legs_business',
        p.other_legs_business::text,

        'qualified_business',
        p.qualified_business::text,

        -- REMAINING BUSINESS

        'remaining_business',

        GREATEST(
            COALESCE(n.target, 0)
            - p.qualified_business,
            0
        )::text,

        'strongest_leg_required',

        GREATEST(
            COALESCE(n.target, 0) / 2
            - p.strongest_leg_business,
            0
        )::text,

        'other_legs_required',

        GREATEST(
            COALESCE(n.target, 0) / 2
            - p.other_legs_business,
            0
        )::text,

        -- PROGRESS DETAILS

        'progress_percentage',

        CASE

            WHEN n.rank_no IS NULL
                THEN 100::numeric

            ELSE LEAST(

                100::numeric,

                TRUNC(
                    p.qualified_business
                    / n.target * 100,
                    2
                )

            )

        END,

        'minimum_legs_completed',
        p.minimum_legs_completed,

        'remaining_business_legs',

        GREATEST(
            3 - p.total_business_legs,
            0
        ),

        'maximum_rank_achieved',
        (s.highest_rank = 10),

        -- ACHIEVEMENT SUMMARY

        'total_ranks',
        10,

        'achieved_ranks',
        s.achieved_ranks,

        'total_prestige_received',
        s.total_prestige_received::text,

        -- RANK COLLECTION

        'rank_collection',

        (

            SELECT jsonb_agg(

                jsonb_build_object(

                    'rank_no',
                    t.rank_no,

                    'target',
                    t.target::text,

                    'prestige_reward',
                    t.prestige_reward::text,

                    'achieved',

                    (
                        h.rank_no IS NOT NULL
                    ),

                    'status',

                    CASE

                        WHEN h.rank_no IS NOT NULL
                            THEN 'ACHIEVED'

                        WHEN t.rank_no = n.rank_no
                            THEN 'IN_PROGRESS'

                        ELSE 'LOCKED'

                    END,

                    'achievement_date',
                    h.recorded_at,

                    'income_status',
                    h.outcome,

                    'credited_amount',
                    COALESCE(h.credited, 0)::text

                )

                ORDER BY t.rank_no

            )

            FROM public.sim_rank_targets t

            LEFT JOIN member_history h

                ON h.rank_no = t.rank_no

        ),

        -- ACHIEVEMENT HISTORY

        'achievement_history',

        (

            SELECT COALESCE(

                jsonb_agg(

                    jsonb_build_object(

                        'rank_no',
                        h.rank_no,

                        'target',
                        h.target::text,

                        'prestige_reward',
                        h.prestige_reward::text,

                        'credited_amount',
                        h.credited::text,

                        'income_status',
                        h.outcome,

                        'achievement_date',
                        h.recorded_at

                    )

                    ORDER BY
                        h.recorded_at DESC,
                        h.rank_no DESC

                ),

                '[]'::jsonb

            )

            FROM member_history h

        )

    )

    FROM progress p

    CROSS JOIN history_summary s

    LEFT JOIN public.sim_rank_targets c

        ON c.rank_no = s.highest_rank

    LEFT JOIN public.sim_rank_targets n

        ON n.rank_no = s.highest_rank + 1

    WHERE EXISTS (

        SELECT 1

        FROM public.profile

        WHERE id = p_user_id

    );

$function$;

-- ==========================================
-- 22. MEMBER RANK DASHBOARD SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_rank_dashboard(uuid)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_rank_dashboard(uuid)
TO service_role;

-- ==========================================
-- 23. ADMIN RANK DASHBOARD ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_admin_rank_dashboard()

RETURNS jsonb

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH member_ranks AS MATERIALIZED (

        SELECT

            p.id AS user_id,

            COALESCE(
                MAX(h.rank_no),
                0
            ) AS current_rank

        FROM public.profile p

        LEFT JOIN public.sim_rank_history h

            ON h.user_id = p.id

        GROUP BY p.id

    ),

    member_summary AS (

        SELECT

            COUNT(*) AS total_members,

            COUNT(*) FILTER (

                WHERE current_rank > 0

            ) AS ranked_members,

            COUNT(*) FILTER (

                WHERE current_rank = 0

            ) AS unranked_members,

            COUNT(*) FILTER (

                WHERE current_rank = 10

            ) AS maximum_rank_members

        FROM member_ranks

    ),

    achievement_summary AS (

        SELECT

            COUNT(*) AS total_achievements,

            COALESCE(
                SUM(h.credited),
                0
            ) AS total_prestige_credited,

            COUNT(*) FILTER (

                WHERE h.outcome = 'HISTORICAL'

            ) AS historical_achievements,

            COUNT(*) FILTER (

                WHERE h.outcome = 'CREDITED'

            ) AS fully_credited,

            COUNT(*) FILTER (

                WHERE h.outcome = 'PARTIAL'

            ) AS partially_credited,

            COUNT(*) FILTER (

                WHERE h.outcome = 'CAP_REACHED'

            ) AS cap_reached,

            COUNT(*) FILTER (

                WHERE h.outcome = 'BLOCKED'

            ) AS blocked_achievements

        FROM public.sim_rank_history h

    ),

    rank_counts AS (

        SELECT

            t.rank_no,

            t.target,

            t.prestige_reward,

            COUNT(m.user_id) AS member_count

        FROM public.sim_rank_targets t

        LEFT JOIN member_ranks m

            ON m.current_rank = t.rank_no

        GROUP BY

            t.rank_no,

            t.target,

            t.prestige_reward

    )

    SELECT jsonb_build_object(

        'success',
        true,

        'is_simulation',
        true,

        -- MEMBER STATISTICS

        'total_members',
        m.total_members,

        'ranked_members',
        m.ranked_members,

        'unranked_members',
        m.unranked_members,

        'maximum_rank_members',
        m.maximum_rank_members,

        -- ACHIEVEMENT STATISTICS

        'total_achievements',
        a.total_achievements,

        'total_prestige_credited',
        a.total_prestige_credited::text,

        'historical_achievements',
        a.historical_achievements,

        'fully_credited',
        a.fully_credited,

        'partially_credited',
        a.partially_credited,

        'cap_reached',
        a.cap_reached,

        'blocked_achievements',
        a.blocked_achievements,

        -- RANK COLLECTION

        'total_rank_categories',

        (

            SELECT COUNT(*)

            FROM public.sim_rank_targets

        ),

        'rank_collection',

        (

            SELECT jsonb_agg(

                jsonb_build_object(

                    'rank_no',
                    r.rank_no,

                    'target',
                    r.target::text,

                    'prestige_reward',
                    r.prestige_reward::text,

                    'member_count',
                    r.member_count

                )

                ORDER BY r.rank_no

            )

            FROM rank_counts r

        )

    )

    FROM member_summary m

    CROSS JOIN achievement_summary a;

$function$;

-- ==========================================
-- 24. ADMIN RANK DASHBOARD SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_admin_rank_dashboard()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_admin_rank_dashboard()
TO service_role;

-- ==========================================
-- 25. ADMIN RANK ACHIEVEMENT HISTORY
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_admin_rank_history(

    p_search text DEFAULT NULL,

    p_rank integer DEFAULT NULL,

    p_from_date date DEFAULT NULL,

    p_to_date date DEFAULT NULL,

    p_limit integer DEFAULT 50,

    p_offset integer DEFAULT 0

)

RETURNS jsonb

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH achievement_records AS (

        SELECT

            h.user_id,

            p.member_id,

            p.full_name,

            p.status AS member_status,

            h.rank_no,

            h.recorded_at,

            h.source_deposit,

            h.event_id,

            h.outcome,

            h.credited,

            t.target,

            t.prestige_reward,

            LAG(h.rank_no) OVER (

                PARTITION BY h.user_id

                ORDER BY h.rank_no

            ) AS previous_rank

        FROM public.sim_rank_history h

        JOIN public.profile p

            ON p.id = h.user_id

        JOIN public.sim_rank_targets t

            ON t.rank_no = h.rank_no

    ),

    filtered_records AS MATERIALIZED (

        SELECT *

        FROM achievement_records a

        WHERE (

            NULLIF(
                TRIM(p_search),
                ''
            ) IS NULL

            OR a.member_id ILIKE
                '%' || TRIM(p_search) || '%'

            OR a.full_name ILIKE
                '%' || TRIM(p_search) || '%'

        )

        AND (

            p_rank IS NULL

            OR a.rank_no = p_rank

        )

        AND (

            p_from_date IS NULL

            OR a.recorded_at >= (

                p_from_date::timestamp
                AT TIME ZONE 'Asia/Kolkata'

            )

        )

        AND (

            p_to_date IS NULL

            OR a.recorded_at < (

                (p_to_date + 1)::timestamp
                AT TIME ZONE 'Asia/Kolkata'

            )

        )

    ),

    paginated_records AS (

        SELECT *

        FROM filtered_records

        ORDER BY

            recorded_at DESC,

            rank_no DESC,

            user_id

        LIMIT LEAST(
            GREATEST(
                COALESCE(p_limit, 50),
                1
            ),
            100
        )

        OFFSET GREATEST(
            COALESCE(p_offset, 0),
            0
        )

    )

    SELECT jsonb_build_object(

        'success',
        true,

        'is_simulation',
        true,

        'total_records',

        (

            SELECT COUNT(*)

            FROM filtered_records

        ),

        'limit',

        LEAST(
            GREATEST(
                COALESCE(p_limit, 50),
                1
            ),
            100
        ),

        'offset',

        GREATEST(
            COALESCE(p_offset, 0),
            0
        ),

        'records',

        (

            SELECT COALESCE(

                jsonb_agg(

                    jsonb_build_object(

                        'achievement_id',

                        'RANK-'
                        || r.member_id::text
                        || '-'
                        || LPAD(
                            r.rank_no::text,
                            2,
                            '0'
                        ),

                        'member_id',
                        r.member_id,

                        'full_name',
                        r.full_name,

                        'member_status',
                        r.member_status,

                        'previous_rank',
                        COALESCE(r.previous_rank, 0),

                        'achieved_rank',
                        r.rank_no,

                        'rank_target',
                        r.target::text,

                        'prestige_reward',
                        r.prestige_reward::text,

                        'credited_amount',
                        r.credited::text,

                        'income_status',
                        r.outcome,

                        'source_deposit',
                        r.source_deposit,

                        'event_id',
                        r.event_id,

                        'recorded_at',
                        r.recorded_at,

                        'recorded_at_ist',

                        TO_CHAR(

                            r.recorded_at
                            AT TIME ZONE 'Asia/Kolkata',

                            'DD-MM-YYYY HH24:MI:SS'

                        )

                    )

                    ORDER BY

                        r.recorded_at DESC,

                        r.rank_no DESC,

                        r.user_id

                ),

                '[]'::jsonb

            )

            FROM paginated_records r

        )

    );

$function$;

-- ==========================================
-- 26. ADMIN RANK HISTORY SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_admin_rank_history(
    text,
    integer,
    date,
    date,
    integer,
    integer
)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_admin_rank_history(
    text,
    integer,
    date,
    date,
    integer,
    integer
)
TO service_role;

-- ==========================================
-- 27. ADMIN UNRANKED MEMBER ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_admin_unranked_members(

    p_search text DEFAULT NULL,

    p_limit integer DEFAULT 50,

    p_offset integer DEFAULT 0

)

RETURNS jsonb

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH unranked_members AS MATERIALIZED (

        SELECT

            p.id AS user_id,

            p.member_id,

            p.full_name,

            p.status AS member_status,

            p.created_at

        FROM public.profile p

        WHERE NOT EXISTS (

            SELECT 1

            FROM public.sim_rank_history h

            WHERE h.user_id = p.id

        )

        AND (

            NULLIF(
                TRIM(p_search),
                ''
            ) IS NULL

            OR p.member_id ILIKE
                '%' || TRIM(p_search) || '%'

            OR p.full_name ILIKE
                '%' || TRIM(p_search) || '%'

        )

    ),

    paginated_members AS (

        SELECT *

        FROM unranked_members

        ORDER BY

            created_at DESC,

            user_id

        LIMIT LEAST(

            GREATEST(
                COALESCE(p_limit, 50),
                1
            ),

            100

        )

        OFFSET GREATEST(
            COALESCE(p_offset, 0),
            0
        )

    )

    SELECT jsonb_build_object(

        'success',
        true,

        'is_simulation',
        true,

        'total_records',

        (

            SELECT COUNT(*)

            FROM unranked_members

        ),

        'limit',

        LEAST(

            GREATEST(
                COALESCE(p_limit, 50),
                1
            ),

            100

        ),

        'offset',

        GREATEST(
            COALESCE(p_offset, 0),
            0
        ),

        'records',

        (

            SELECT COALESCE(

                jsonb_agg(

                    jsonb_build_object(

                        'member_id',
                        m.member_id,

                        'full_name',
                        m.full_name,

                        'member_status',
                        m.member_status,

                        'current_rank',
                        0,

                        'rank_name',
                        'UNRANKED',

                        'registered_at',
                        m.created_at,

                        'registered_at_ist',

                        TO_CHAR(

                            m.created_at
                            AT TIME ZONE 'Asia/Kolkata',

                            'DD-MM-YYYY HH24:MI:SS'

                        )

                    )

                    ORDER BY

                        m.created_at DESC,

                        m.user_id

                ),

                '[]'::jsonb

            )

            FROM paginated_members m

        )

    );

$function$;

-- ==========================================
-- 28. UNRANKED MEMBER ACCESS SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_admin_unranked_members(
    text,
    integer,
    integer
)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_admin_unranked_members(
    text,
    integer,
    integer
)
TO service_role;

-- ==========================================
-- 29. RELOAD DATABASE SCHEMA
-- ==========================================

NOTIFY pgrst, 'reload schema';

-- ==========================================
-- 30. COMPLETE RANK ACHIEVEMENT MIGRATION
-- ==========================================

COMMIT;