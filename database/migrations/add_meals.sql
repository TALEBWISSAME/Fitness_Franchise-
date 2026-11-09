-- Apply after tables.sql; additive, no fixtures. Run as the schema owner.
BEGIN;
CREATE TABLE IF NOT EXISTS public.meals (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL CHECK (length(btrim(name)) > 0),
    meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK')),
    meal_date DATE NOT NULL
);
CREATE INDEX IF NOT EXISTS meals_owner_date_idx ON public.meals(adherent_id, meal_date, id);
GRANT SELECT, INSERT ON public.meals TO fitness_app;
GRANT USAGE, SELECT ON SEQUENCE public.meals_id_seq TO fitness_app;
COMMIT;
