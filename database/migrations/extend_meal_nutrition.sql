-- Apply after add_meals.sql as schema owner. Existing meals stay intact.
BEGIN;
ALTER TABLE public.meals
    ADD COLUMN IF NOT EXISTS portions NUMERIC(4,2) NOT NULL DEFAULT 1 CHECK (portions > 0 AND portions <= 20),
    ADD COLUMN IF NOT EXISTS foods JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(foods) = 'array');
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meals TO fitness_app;
COMMIT;
