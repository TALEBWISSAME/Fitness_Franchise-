-- Run as schema owner after tables.sql. Optional, member-defined targets only.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nutrition_goals (
    adherent_id BIGINT PRIMARY KEY REFERENCES public.adherents(id) ON DELETE CASCADE,
    calories NUMERIC(8,2) CHECK (calories > 0 AND calories <= 100000),
    protein NUMERIC(8,2) CHECK (protein > 0 AND protein <= 100000),
    carbs NUMERIC(8,2) CHECK (carbs > 0 AND carbs <= 100000),
    fat NUMERIC(8,2) CHECK (fat > 0 AND fat <= 100000)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nutrition_goals TO fitness_app;
COMMIT;
