BEGIN;

-- ==========================================
-- ULTRON PRESTIGE INSTANT INCOME ENGINE
-- 1. FIVE LEVEL LEG BUSINESS
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_prestige_leg_business(
    p_user_id uuid
)

RETURNS TABLE (
    direct_id uuid,
    direct_member_id text,
    team_business numeric
)

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH RECURSIVE network AS (

        SELECT

            d.id AS leg_id,

            d.id AS node_id,

            d.member_id,

            1 AS network_level,

            ARRAY[p.id, d.id] AS path

        FROM public.profile p

        JOIN public.profile d
            ON d.referral_id = p.member_id

        WHERE p.id = p_user_id

          AND d.id <> p.id

        UNION ALL

        SELECT

            n.leg_id,

            c.id,

            c.member_id,

            n.network_level + 1,

            n.path || c.id

        FROM network n

        JOIN public.profile c
            ON c.referral_id = n.member_id

        WHERE n.network_level < 5

          AND NOT (
              c.id = ANY(n.path)
          )

    )

    SELECT

        n.leg_id,

        p.member_id::text,

        COALESCE(
            SUM(d.converted_amount),
            0
        ) AS team_business

    FROM network n

    JOIN public.profile p
        ON p.id = n.leg_id

    LEFT JOIN public.deposits d

        ON d.user_id = n.node_id

        AND d.status = 'APPROVED'

        AND d.is_simulation = true

        AND d.settlement_currency = 'USDT'

    GROUP BY

        n.leg_id,

        p.member_id

    ORDER BY

        COALESCE(
            SUM(d.converted_amount),
            0
        ) DESC,

        n.leg_id;

$function$;

REVOKE ALL ON FUNCTION
public.get_simulated_prestige_leg_business(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 2. PRESTIGE RANK QUALIFICATION ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_prestige_qualification(
    p_user_id uuid
)

RETURNS TABLE (

    direct_legs integer,

    total_business numeric,

    strongest_leg numeric,

    other_legs numeric,

    qualified_business numeric,

    achieved_rank integer,

    rank_name text,

    business_target numeric,

    reward_rate numeric,

    reward_amount numeric

)

LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

    WITH leg_business AS MATERIALIZED (

        SELECT *

        FROM public.get_simulated_prestige_leg_business(
            p_user_id
        )

        WHERE team_business > 0

    ),

    business_summary AS (

        SELECT

            COUNT(*)::integer AS leg_count,

            COALESCE(
                SUM(team_business),
                0
            ) AS total_amount,

            COALESCE(
                MAX(team_business),
                0
            ) AS strongest_amount

        FROM leg_business

    ),

    matching_summary AS (

        SELECT

            b.leg_count,

            b.total_amount,

            b.strongest_amount,

            b.total_amount
                - b.strongest_amount
                AS other_amount,

            CASE

                WHEN b.leg_count >= 3 THEN

                    LEAST(

                        b.strongest_amount,

                        b.total_amount
                            - b.strongest_amount

                    ) * 2

                ELSE 0::numeric

            END AS matched_amount

        FROM business_summary b

    )

    SELECT

        m.leg_count,

        m.total_amount,

        m.strongest_amount,

        m.other_amount,

        m.matched_amount,

        COALESCE(r.rank_no, 0),

        COALESCE(
            r.rank_name::text,
            'UNRANKED'
        ),

        COALESCE(r.business_target, 0),

        COALESCE(r.reward_rate, 0.50),

        COALESCE(

            TRUNC(

                r.business_target
                * r.reward_rate / 100,

                8

            ),

            0

        )

    FROM matching_summary m

    LEFT JOIN LATERAL (

        SELECT

            t.rank_no,

            t.rank_name,

            t.business_target,

            t.reward_rate

        FROM public.simulated_prestige_ranks t

        WHERE t.business_target
              <= m.matched_amount

          AND t.is_simulation = true

          AND m.leg_count >= 3

        ORDER BY t.rank_no DESC

        LIMIT 1

    ) r ON true;

$function$;

REVOKE ALL ON FUNCTION
public.get_simulated_prestige_qualification(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 3. ONE TIME PRESTIGE INCOME ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.process_simulated_prestige_instant(
    p_user_id uuid
)

RETURNS jsonb

LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''

AS $function$

DECLARE

    v_qualification record;
    v_rank record;

    v_own_deposit numeric;
    v_member_status text;

    v_event_key text;
    v_result jsonb;
    v_status text;

    v_credited numeric;
    v_cancelled numeric;

    v_income_month date;

    v_processed integer := 0;
    v_total_credited numeric := 0;

BEGIN

    -- VALIDATE MEMBER ID

    IF p_user_id IS NULL THEN

        RAISE EXCEPTION
            'Member ID required';

    END IF;

    -- PREVENT CONCURRENT INCOME PROCESSING

    PERFORM pg_advisory_xact_lock(

        hashtextextended(

            'ULTRON_SIM_INCOME:'
            || p_user_id::text,

            0

        )

    );

    -- VERIFY MEMBER STATUS

    SELECT p.status::text

    INTO v_member_status

    FROM public.profile p

    WHERE p.id = p_user_id

    FOR SHARE;

    IF v_member_status IS DISTINCT FROM 'ACTIVE' THEN

        RETURN jsonb_build_object(

            'success', true,

            'qualified', false,

            'reason', 'MEMBER_NOT_ACTIVE'

        );

    END IF;

    -- CHECK OWN APPROVED DEPOSIT

    SELECT COALESCE(

        SUM(d.converted_amount),

        0

    )

    INTO v_own_deposit

    FROM public.deposits d

    WHERE d.user_id = p_user_id

      AND d.status = 'APPROVED'

      AND d.is_simulation = true

      AND d.settlement_currency = 'USDT';

    IF v_own_deposit < 50 THEN

        RETURN jsonb_build_object(

            'success', true,

            'qualified', false,

            'reason', 'MINIMUM_DEPOSIT_REQUIRED'

        );

    END IF;

    -- GET RANK QUALIFICATION

    SELECT *

    INTO v_qualification

    FROM public.get_simulated_prestige_qualification(
        p_user_id
    );

    IF v_qualification.achieved_rank < 1 THEN

        RETURN jsonb_build_object(

            'success', true,

            'qualified', false,

            'reason', 'RANK_NOT_ACHIEVED'

        );

    END IF;

    -- CURRENT INCOME MONTH IN IST

    v_income_month :=

        date_trunc(

            'month',

            clock_timestamp()
            AT TIME ZONE 'Asia/Kolkata'

        )::date;

    -- PROCESS EACH NEW RANK

    FOR v_rank IN

        SELECT

            r.rank_no,

            r.rank_name,

            r.business_target,

            r.reward_rate,

            TRUNC(

                r.business_target
                * r.reward_rate / 100,

                8

            ) AS reward_amount

        FROM public.simulated_prestige_ranks r

        WHERE r.rank_no <=
              v_qualification.achieved_rank

          AND r.is_simulation = true

          AND NOT EXISTS (

              SELECT 1

              FROM public.simulated_prestige_achievements a

              WHERE a.user_id = p_user_id

                AND a.rank_no = r.rank_no

          )

        ORDER BY r.rank_no ASC

    LOOP

        -- EXISTING UNIQUE EVENT KEY FORMAT

        v_event_key :=

            'SIM:PRESTIGE:'

            || p_user_id::text

            || ':RANK:'

            || v_rank.rank_no::text;

        -- CREDIT PRESTIGE WALLET

        v_result :=

            public.credit_simulated_income(

                p_user_id,

                'PRESTIGE',

                v_event_key,

                v_rank.reward_amount

            );

        -- VERIFY CREDIT RESULT

        IF NOT COALESCE(

            (v_result ->> 'success')::boolean,

            false

        ) THEN

            RAISE EXCEPTION
                'Prestige income credit failed';

        END IF;

        v_status := v_result ->> 'status';

        IF v_status = 'BLOCKED' THEN

            CONTINUE;

        END IF;

        IF v_status IS NULL

           OR v_status NOT IN (

               'CREDITED',

               'PARTIAL',

               'CAP_REACHED'

           )

        THEN

            RAISE EXCEPTION
                'Invalid prestige credit status';

        END IF;

        -- VERIFY CREDITED AMOUNT

        v_credited :=

            (v_result ->> 'credited_amount')::numeric;

        IF v_credited IS NULL

           OR v_credited < 0

           OR v_credited > v_rank.reward_amount

        THEN

            RAISE EXCEPTION
                'Invalid prestige credited amount';

        END IF;

        v_cancelled :=

            v_rank.reward_amount - v_credited;

        -- SAVE ACHIEVEMENT HISTORY

        INSERT INTO
        public.simulated_prestige_achievements (

            user_id,

            rank_no,

            income_month,

            team_business,

            calculated_reward,

            credited_reward,

            cancelled_reward,

            status,

            event_key,

            processed_at,

            is_simulation

        )

        VALUES (

            p_user_id,

            v_rank.rank_no,

            v_income_month,

            v_qualification.total_business,

            v_rank.reward_amount,

            v_credited,

            v_cancelled,

            v_status,

            v_event_key,

            clock_timestamp(),

            true

        );

        v_processed := v_processed + 1;

        v_total_credited :=

            v_total_credited + v_credited;

    END LOOP;

    -- RETURN PROCESSING RESULT

    RETURN jsonb_build_object(

        'success', true,

        'qualified', true,

        'current_rank',
        v_qualification.achieved_rank,

        'rank_name',
        v_qualification.rank_name,

        'new_achievements',
        v_processed,

        'total_credited',
        v_total_credited,

        'is_simulation',
        true

    );

END;

$function$;

-- ==========================================
-- 4. PRIVATE FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.process_simulated_prestige_instant(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 5. AUTOMATIC PRESTIGE APPROVAL TRIGGER
-- ==========================================

CREATE OR REPLACE FUNCTION
public.trigger_simulated_prestige_instant()

RETURNS trigger

LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''

AS $function$

DECLARE

    v_member record;

BEGIN

    -- VERIFY APPROVED DEPOSIT

    IF OLD.status = 'PENDING'

       AND NEW.status = 'APPROVED'

       AND NEW.is_simulation = true

       AND NEW.settlement_currency = 'USDT'

    THEN

        -- FIND DEPOSIT OWNER AND 5 UPLINES

        FOR v_member IN

            WITH RECURSIVE upline AS (

                SELECT

                    p.id AS user_id,

                    p.member_id,

                    p.referral_id,

                    0 AS network_level,

                    ARRAY[p.id] AS path

                FROM public.profile p

                WHERE p.id = NEW.user_id

                UNION ALL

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
                  BETWEEN 0 AND 5

            ORDER BY u.user_id

        LOOP

            -- PROCESS ONE TIME PRESTIGE INCOME

            PERFORM

                public.process_simulated_prestige_instant(

                    v_member.user_id

                );

        END LOOP;

    END IF;

    RETURN NEW;

END;

$function$;

-- ==========================================
-- 6. PRESTIGE TRIGGER SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.trigger_simulated_prestige_instant()

FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 7. CONNECT DEPOSIT APPROVAL
-- ==========================================

DROP TRIGGER IF EXISTS
trg_simulated_prestige_approval

ON public.deposits;

CREATE TRIGGER trg_simulated_prestige_approval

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
public.trigger_simulated_prestige_instant();

-- ==========================================
-- 8. UPDATE AUTOMATIC INCOME SCHEDULER
-- ==========================================

CREATE OR REPLACE FUNCTION
public.run_simulated_income_scheduler()

RETURNS jsonb

LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''

AS $function$

DECLARE

    v_now timestamp;

    v_today date;

    v_month date;

    v_result jsonb := '{}'::jsonb;

BEGIN

    -- INDIAN STANDARD TIME

    v_now :=

        clock_timestamp()
        AT TIME ZONE 'Asia/Kolkata';

    v_today := v_now::date;

    v_month :=

        date_trunc(
            'month',
            v_now
        )::date;

    -- PREVENT SIMULTANEOUS SCHEDULER RUNS

    IF NOT pg_try_advisory_xact_lock(

        hashtextextended(

            'ULTRON_SIM_INCOME_SCHEDULER',

            0

        )

    ) THEN

        RETURN jsonb_build_object(

            'success', false,

            'message', 'Scheduler already running'

        );

    END IF;

    -- ======================================
    -- INFINITY INCOME
    -- 1ST OF EVERY MONTH
    -- ======================================

    IF EXTRACT(DAY FROM v_today) = 1 THEN

        v_result := v_result ||

            jsonb_build_object(

                'infinity',

                public.process_simulated_infinity_month(
                    v_month
                )

            );

    END IF;

    -- ======================================
    -- PULSE INCOME
    -- EVERY SUNDAY
    -- ======================================

    IF EXTRACT(ISODOW FROM v_today) = 7 THEN

        v_result := v_result ||

            jsonb_build_object(

                'pulse',

                public.process_simulated_pulse_week(
                    v_today
                )

            );

    END IF;

    -- ======================================
    -- SYNERGY INCOME
    -- 2ND OF EVERY MONTH
    -- ======================================

    IF EXTRACT(DAY FROM v_today) = 2 THEN

        v_result := v_result ||

            jsonb_build_object(

                'synergy',

                public.process_simulated_synergy_month(
                    v_month
                )

            );

    END IF;

    -- ======================================
    -- PRESTIGE INCOME
    -- HANDLED BY DEPOSIT APPROVAL TRIGGER
    -- ======================================

    RETURN jsonb_build_object(

        'success', true,

        'timezone', 'Asia/Kolkata',

        'processing_date', v_today,

        'results', v_result,

        'is_simulation', true

    );

END;

$function$;

-- ==========================================
-- 9. PRESTIGE RANK DASHBOARD PROGRESS
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_prestige_rank_progress(
    p_user_id uuid
)

RETURNS jsonb

LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

DECLARE

    v_dashboard jsonb;

    v_qualification record;

    v_next_target numeric;

    v_progress numeric := 0;

    v_remaining numeric := 0;

    v_strong_required numeric := 0;

    v_other_required numeric := 0;

    v_next_reward numeric := 0;

    v_own_deposit numeric := 0;

    v_next_rank integer;

    v_maximum_rank boolean;

BEGIN

    -- VALIDATE MEMBER

    IF p_user_id IS NULL THEN

        RAISE EXCEPTION
            'Member ID required';

    END IF;

    -- LOAD EXISTING PRESTIGE DASHBOARD

    v_dashboard :=

        public.get_simulated_prestige_dashboard(
            p_user_id
        );

    -- LOAD FIVE LEVEL QUALIFICATION

    SELECT *

    INTO v_qualification

    FROM public.get_simulated_prestige_qualification(
        p_user_id
    );

    -- LOAD OWN APPROVED DEPOSIT

    SELECT COALESCE(

        SUM(d.converted_amount),

        0

    )

    INTO v_own_deposit

    FROM public.deposits d

    WHERE d.user_id = p_user_id

      AND d.status = 'APPROVED'

      AND d.is_simulation = true

      AND d.settlement_currency = 'USDT';

    -- GET NEXT RANK DETAILS

    v_next_rank :=

        (v_dashboard ->> 'next_rank')::integer;

    v_next_target :=

        COALESCE(

            (v_dashboard ->> 'next_rank_target')::numeric,

            0

        );

    v_maximum_rank :=

        COALESCE(

            (v_dashboard ->> 'maximum_rank_achieved')::boolean,

            false

        );

    -- MAXIMUM RANK ACHIEVED

    IF v_maximum_rank THEN

        v_progress := 100;

        v_remaining := 0;

        v_strong_required := 0;

        v_other_required := 0;

        v_next_reward := 0;

    ELSIF v_next_target > 0 THEN

        -- PROGRESS PERCENTAGE

        v_progress :=

            LEAST(

                100::numeric,

                TRUNC(

                    (
                        v_qualification.qualified_business
                        / v_next_target
                    ) * 100,

                    2

                )

            );

        -- REMAINING QUALIFIED BUSINESS

        v_remaining :=

            GREATEST(

                v_next_target
                - v_qualification.qualified_business,

                0

            );

        -- STRONGEST LEG REQUIREMENT

        v_strong_required :=

            GREATEST(

                (v_next_target / 2)
                - v_qualification.strongest_leg,

                0

            );

        -- OTHER LEGS REQUIREMENT

        v_other_required :=

            GREATEST(

                (v_next_target / 2)
                - v_qualification.other_legs,

                0

            );

        -- NEXT RANK PRESTIGE REWARD

        SELECT TRUNC(

            r.business_target
            * r.reward_rate / 100,

            8

        )

        INTO v_next_reward

        FROM public.simulated_prestige_ranks r

        WHERE r.rank_no = v_next_rank

          AND r.is_simulation = true;

    END IF;

    -- RETURN COMPLETE DASHBOARD DATA

    RETURN v_dashboard ||

        jsonb_build_object(

            'total_team_business',
            v_qualification.total_business::text,

            'qualified_business',
            v_qualification.qualified_business::text,

            'strongest_leg_business',
            v_qualification.strongest_leg::text,

            'other_legs_business',
            v_qualification.other_legs::text,

            'total_business_legs',
            v_qualification.direct_legs,

            'minimum_legs_completed',
            v_qualification.direct_legs >= 3,

            'remaining_business_legs',

            GREATEST(

                3 - v_qualification.direct_legs,

                0

            ),

            'remaining_business',
            v_remaining::text,

            'strongest_leg_required',
            v_strong_required::text,

            'other_legs_required',
            v_other_required::text,

            'progress_percentage',
            v_progress,

            'next_rank_reward',
            COALESCE(v_next_reward, 0)::text,

            'own_approved_deposit',
            v_own_deposit::text,

            'own_deposit_qualified',
            v_own_deposit >= 50,

            'minimum_own_deposit',
            50,

            'network_depth',
            5,

            'matching_rule',
            '50:50',

            'minimum_business_legs',
            3,

            'is_simulation',
            true

        );

END;

$function$;

-- ==========================================
-- 10. RANK PROGRESS SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_prestige_rank_progress(uuid)

FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_prestige_rank_progress(uuid)

TO service_role;

-- ==========================================
-- 11. COMPLETE RANK ACHIEVEMENT DASHBOARD
-- ==========================================

CREATE OR REPLACE FUNCTION
public.get_simulated_rank_dashboard(
    p_user_id uuid
)

RETURNS jsonb

LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''

AS $function$

DECLARE

    v_dashboard jsonb;

    v_rank_collection jsonb;

    v_achievement_history jsonb;

    v_next_rank integer;

    v_total_achievements integer;

BEGIN

    -- VALIDATE MEMBER

    IF p_user_id IS NULL THEN

        RAISE EXCEPTION
            'Member ID required';

    END IF;

    -- LOAD COMPLETE RANK PROGRESS

    v_dashboard :=

        public.get_simulated_prestige_rank_progress(
            p_user_id
        );

    v_next_rank :=

        (v_dashboard ->> 'next_rank')::integer;

    -- LOAD ALL RANK CARDS

    SELECT COALESCE(

        jsonb_agg(

            jsonb_build_object(

                'rank_no',
                r.rank_no,

                'rank_name',
                r.rank_name,

                'business_target',
                r.business_target::text,

                'reward_rate',
                r.reward_rate::text,

                'prestige_reward',

                TRUNC(

                    r.business_target
                    * r.reward_rate / 100,

                    8

                )::text,

                'achieved',

                COALESCE(

                    a.status IN (

                        'CREDITED',
                        'PARTIAL',
                        'CAP_REACHED'

                    ),

                    false

                ),

                'rank_status',

                CASE

                    WHEN a.status IN (

                        'CREDITED',
                        'PARTIAL',
                        'CAP_REACHED'

                    ) THEN 'ACHIEVED'

                    WHEN a.status = 'SKIPPED'
                        THEN 'SKIPPED'

                    WHEN a.status = 'PENDING'
                        THEN 'PENDING'

                    WHEN r.rank_no = v_next_rank
                        THEN 'IN_PROGRESS'

                    ELSE 'LOCKED'

                END,

                'income_status',
                a.status,

                'credited_reward',
                COALESCE(a.credited_reward, 0)::text,

                'achievement_date',
                a.achieved_at

            )

            ORDER BY r.rank_no

        ),

        '[]'::jsonb

    )

    INTO v_rank_collection

    FROM public.simulated_prestige_ranks r

    LEFT JOIN public.simulated_prestige_achievements a

        ON a.rank_no = r.rank_no

        AND a.user_id = p_user_id

        AND a.is_simulation = true

    WHERE r.is_simulation = true;

    -- LOAD ACHIEVEMENT HISTORY

    SELECT COALESCE(

        jsonb_agg(

            jsonb_build_object(

                'achievement_id',
                a.id,

                'rank_no',
                a.rank_no,

                'rank_name',
                r.rank_name,

                'business_target',
                r.business_target::text,

                'team_business',
                a.team_business::text,

                'calculated_reward',
                a.calculated_reward::text,

                'credited_reward',
                a.credited_reward::text,

                'cancelled_reward',
                a.cancelled_reward::text,

                'status',
                a.status,

                'achieved_at',
                a.achieved_at,

                'achieved_at_ist',

                TO_CHAR(

                    a.achieved_at
                    AT TIME ZONE 'Asia/Kolkata',

                    'DD-MM-YYYY HH24:MI:SS'

                ),

                'processed_at_ist',

                TO_CHAR(

                    a.processed_at
                    AT TIME ZONE 'Asia/Kolkata',

                    'DD-MM-YYYY HH24:MI:SS'

                )

            )

            ORDER BY

                a.achieved_at DESC,

                a.rank_no DESC

        ),

        '[]'::jsonb

    )

    INTO v_achievement_history

    FROM public.simulated_prestige_achievements a

    JOIN public.simulated_prestige_ranks r

        ON r.rank_no = a.rank_no

    WHERE a.user_id = p_user_id

      AND a.is_simulation = true

      AND r.is_simulation = true;

    -- COUNT ACHIEVED RANKS

    SELECT COUNT(*)::integer

    INTO v_total_achievements

    FROM public.simulated_prestige_achievements a

    WHERE a.user_id = p_user_id

      AND a.is_simulation = true

      AND a.status IN (

          'CREDITED',
          'PARTIAL',
          'CAP_REACHED'

      );

    -- RETURN COMPLETE DASHBOARD

    RETURN v_dashboard ||

        jsonb_build_object(

            'success',
            true,

            'total_ranks',
            jsonb_array_length(v_rank_collection),

            'total_achievements',
            v_total_achievements,

            'rank_collection',
            v_rank_collection,

            'achievement_history',
            v_achievement_history,

            'is_simulation',
            true

        );

END;

$function$;

-- ==========================================
-- 12. COMPLETE DASHBOARD SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.get_simulated_rank_dashboard(uuid)

FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.get_simulated_rank_dashboard(uuid)

TO service_role;

-- ==========================================
-- 13. DISABLE LEGACY MONTHLY PRESTIGE ENGINE
-- ==========================================

CREATE OR REPLACE FUNCTION
public.process_simulated_prestige_month(
    p_income_month date
)

RETURNS jsonb

LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''

AS $function$

BEGIN

    RETURN jsonb_build_object(

        'success', false,

        'status', 'DISABLED',

        'message',
        'Monthly Prestige processing disabled. Instant rank processing enabled.',

        'income_month',
        p_income_month,

        'processed_members',
        0,

        'total_credited',
        0,

        'is_simulation',
        true

    );

END;

$function$;

-- ==========================================
-- 14. LEGACY FUNCTION ACCESS PROTECTION
-- ==========================================

REVOKE ALL ON FUNCTION
public.process_simulated_prestige_month(date)

FROM PUBLIC, anon, authenticated, service_role;

-- ==========================================
-- 15. PROTECT AUTOMATIC INCOME SCHEDULER
-- ==========================================

REVOKE ALL ON FUNCTION
public.run_simulated_income_scheduler()

FROM PUBLIC, anon, authenticated;

-- ==========================================
-- 16. RELOAD SUPABASE API SCHEMA
-- ==========================================

NOTIFY pgrst, 'reload schema';

-- ==========================================
-- 17. COMPLETE PRESTIGE ENGINE MIGRATION
-- ==========================================

COMMIT;