-- Run as schema owner after add_personal_recipes.sql. Re-runnable, no fixtures.
-- Existing nutrition snapshots and totals are unchanged.
BEGIN;
ALTER TABLE public.personal_recipes ADD COLUMN IF NOT EXISTS photo BYTEA;
ALTER TABLE public.personal_recipes ADD COLUMN IF NOT EXISTS photo_version BIGINT NOT NULL DEFAULT 0;
-- Ensure the provenance column from the previous migration is also present.
ALTER TABLE public.meals ADD COLUMN IF NOT EXISTS recipe_id VARCHAR(60);
ALTER TABLE public.meals ADD COLUMN IF NOT EXISTS photo BYTEA;
COMMIT;
