-- Run as schema owner after the existing food catalogue and meal migrations.
-- Additive and re-runnable. No changes to existing meals or nutrition snapshots.
BEGIN;
CREATE TABLE IF NOT EXISTS public.personal_recipes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL CHECK (length(btrim(name)) > 0),
    portions NUMERIC(4,2) NOT NULL CHECK (portions > 0 AND portions <= 20),
    foods JSONB NOT NULL CHECK (jsonb_typeof(foods) = 'array' AND jsonb_array_length(foods) BETWEEN 1 AND 50),
    instructions VARCHAR(3000) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS personal_recipes_owner_idx ON public.personal_recipes(adherent_id, id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_recipes TO fitness_app;
GRANT USAGE, SELECT ON SEQUENCE public.personal_recipes_id_seq TO fitness_app;
COMMIT;
