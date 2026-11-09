-- Apply after tables.sql. No health fixtures or existing data are modified.
BEGIN;
CREATE TABLE IF NOT EXISTS public.health_records (
    adherent_id BIGINT PRIMARY KEY REFERENCES public.adherents(id) ON DELETE CASCADE,
    height_cm NUMERIC(5,2) CHECK (height_cm > 0 AND height_cm <= 300),
    weight_kg NUMERIC(6,2) CHECK (weight_kg > 0 AND weight_kg <= 700)
);
CREATE TABLE IF NOT EXISTS public.health_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
    category VARCHAR(20) NOT NULL CHECK (category IN ('INJURY', 'ALLERGY', 'LIMITATION')),
    description VARCHAR(300) NOT NULL CHECK (length(btrim(description)) > 0)
);
CREATE INDEX IF NOT EXISTS health_items_owner_idx ON public.health_items(adherent_id, id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.health_records, public.health_items TO fitness_app;
GRANT USAGE, SELECT ON SEQUENCE public.health_items_id_seq TO fitness_app;
COMMIT;
