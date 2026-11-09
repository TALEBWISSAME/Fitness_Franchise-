-- Run as schema owner, after add_consumed_meal_portions.sql.
-- Only recipe provenance is added; foods and nutritional snapshots stay unchanged.
BEGIN;
ALTER TABLE public.meals ADD COLUMN IF NOT EXISTS recipe_id VARCHAR(60);
COMMIT;
