-- After extend_meal_nutrition.sql. Existing meals remain entirely consumed.
BEGIN;
ALTER TABLE public.meals ADD COLUMN IF NOT EXISTS consumed_portions NUMERIC(4,2);
UPDATE public.meals SET consumed_portions = portions WHERE consumed_portions IS NULL;
ALTER TABLE public.meals ALTER COLUMN consumed_portions SET NOT NULL;
ALTER TABLE public.meals ALTER COLUMN consumed_portions SET DEFAULT 1;
DO $constraint$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='meals_consumed_portions_check' AND conrelid='public.meals'::regclass) THEN
        ALTER TABLE public.meals ADD CONSTRAINT meals_consumed_portions_check
            CHECK (consumed_portions > 0 AND consumed_portions <= portions);
    END IF;
END
$constraint$;
COMMIT;
