-- Allow the simulator to remove only rows referenced by simulation_records.
-- Run as the database/schema owner after the simulator and feature migrations.
-- No rows are changed by this migration.
BEGIN;

DO $simulator_cleanup_grants$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fitness_app') THEN
        RAISE EXCEPTION 'Required application role fitness_app does not exist';
    END IF;

    GRANT DELETE ON public.badge_session_activities,
        public.badge_session_programs,
        public.badge_sessions,
        public.training_results,
        public.training_exercises,
        public.training_programs,
        public.sport_badges
    TO fitness_app;
END
$simulator_cleanup_grants$;

COMMIT;
