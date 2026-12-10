-- Run as schema owner after add_personal_recipes.sql. Existing recipes stay valid.
BEGIN;
ALTER TABLE public.personal_recipes
    ADD COLUMN IF NOT EXISTS description VARCHAR(500),
    ADD COLUMN IF NOT EXISTS category VARCHAR(20) CHECK (category IN ('BREAKFAST','LUNCH','DINNER','SNACK')),
    ADD COLUMN IF NOT EXISTS minutes INTEGER CHECK (minutes BETWEEN 1 AND 1440);
COMMIT;
