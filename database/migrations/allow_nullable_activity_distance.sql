-- Non-distance equipment must store NULL instead of inventing a distance.
-- Existing recorded distances are preserved.
BEGIN;

DO $activity_distance_nullable$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'activities'
          AND column_name = 'distance_km'
    ) THEN
        RAISE EXCEPTION 'Expected public.activities.distance_km before allowing NULL';
    END IF;

    ALTER TABLE public.activities
        ALTER COLUMN distance_km DROP NOT NULL;
END
$activity_distance_nullable$;

COMMIT;
