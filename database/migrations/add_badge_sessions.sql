-- Additive. After tables.sql, account ownership, sprint3_training.sql and add_sport_badges.sql.
-- No historical activity or exercise is reclassified. Execute as schema owner.
BEGIN;
CREATE TABLE IF NOT EXISTS public.badge_sessions (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
 status VARCHAR(24) NOT NULL CHECK(status IN ('COMPLETED','CANCELLED','DELETED','NEEDS_CONFIRMATION')),
 performed_date DATE NOT NULL,
 completed_at TIMESTAMPTZ,
 CHECK ((status='COMPLETED') = (completed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS badge_sessions_owner_state_idx ON public.badge_sessions(adherent_id,status,id);
CREATE TABLE IF NOT EXISTS public.badge_session_activities (
 activity_id BIGINT PRIMARY KEY REFERENCES public.activities(id) ON DELETE RESTRICT,
 session_id BIGINT NOT NULL REFERENCES public.badge_sessions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS badge_session_activities_session_idx ON public.badge_session_activities(session_id);
CREATE TABLE IF NOT EXISTS public.badge_session_programs (
 program_id BIGINT PRIMARY KEY REFERENCES public.training_programs(id) ON DELETE RESTRICT,
 session_id BIGINT NOT NULL REFERENCES public.badge_sessions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS badge_session_programs_session_idx ON public.badge_session_programs(session_id);
GRANT SELECT,INSERT,UPDATE ON public.badge_sessions TO fitness_app;
GRANT SELECT,INSERT ON public.badge_session_activities,public.badge_session_programs TO fitness_app;
GRANT USAGE,SELECT ON SEQUENCE public.badge_sessions_id_seq TO fitness_app;
COMMIT;
