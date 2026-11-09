-- Run after the Sprint 2 schema as its owner. No activity is reclassified.
BEGIN;
CREATE TABLE IF NOT EXISTS public.sport_badges (
    adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
    badge_code VARCHAR(30) NOT NULL CHECK (badge_code IN ('FIRST_WORKOUT','ON_TRACK','TEN_WORKOUTS')),
    acquired_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (adherent_id, badge_code)
);
GRANT SELECT, INSERT ON public.sport_badges TO fitness_app;
COMMIT;
