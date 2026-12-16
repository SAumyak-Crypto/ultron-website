BEGIN;

CREATE TABLE public.simulated_income_events (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id uuid NOT NULL
        REFERENCES public.profile(id)
        ON DELETE RESTRICT,

    income_type text NOT NULL
        CHECK (
            income_type IN (
                'IGNITE',
                'INFINITY',
                'PULSE',
                'SYNERGY',
                'PRESTIGE'
            )
        ),

    event_key text NOT NULL UNIQUE,

    calculated_amount numeric(24,8) NOT NULL,

    credited_amount numeric(24,8) NOT NULL DEFAULT 0,

    cancelled_amount numeric(24,8) NOT NULL DEFAULT 0,

    status text NOT NULL
        CHECK (
            status IN (
                'CREDITED',
                'PARTIAL',
                'CAP_REACHED',
                'BLOCKED'
            )
        ),

    is_simulation boolean NOT NULL DEFAULT true
        CHECK (is_simulation = true),

    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT valid_simulated_income_amounts
        CHECK (
            calculated_amount > 0
            AND credited_amount >= 0
            AND cancelled_amount >= 0
            AND calculated_amount <> 'NaN'::numeric
            AND credited_amount <> 'NaN'::numeric
            AND cancelled_amount <> 'NaN'::numeric
            AND calculated_amount =
                credited_amount + cancelled_amount
        )

);

CREATE INDEX idx_simulated_income_events_user
ON public.simulated_income_events (
    user_id,
    created_at DESC
);

ALTER TABLE public.simulated_income_events
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.simulated_income_events
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE public.simulated_income_events
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;