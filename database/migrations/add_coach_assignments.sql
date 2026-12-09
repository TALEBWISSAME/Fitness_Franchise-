BEGIN;

CREATE TABLE IF NOT EXISTS public.coach_assignments (
    member_id BIGINT PRIMARY KEY,
    coach_id BIGINT NOT NULL,
    assigned_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT coach_assignments_member_fk
        FOREIGN KEY (member_id) REFERENCES public.adherents(id) ON DELETE CASCADE,
    CONSTRAINT coach_assignments_coach_fk
        FOREIGN KEY (coach_id) REFERENCES public.adherents(id) ON DELETE CASCADE,
    CONSTRAINT coach_assignments_distinct_accounts
        CHECK (member_id <> coach_id)
);

CREATE INDEX IF NOT EXISTS coach_assignments_coach_idx
    ON public.coach_assignments (coach_id, member_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.coach_assignments TO fitness_app;

COMMIT;
