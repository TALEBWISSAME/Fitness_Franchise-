-- Add explicit operational states without deleting equipment referenced by activities.
BEGIN;

ALTER TABLE public.equipments
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'AVAILABLE';

UPDATE public.equipments
SET status = 'AVAILABLE'
WHERE status IS NULL;

ALTER TABLE public.equipments
    ALTER COLUMN status SET DEFAULT 'AVAILABLE',
    ALTER COLUMN status SET NOT NULL;

DO $equipment_status_constraint$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'equipments_status_allowed'
          AND conrelid = 'public.equipments'::regclass
    ) THEN
        ALTER TABLE public.equipments
            ADD CONSTRAINT equipments_status_allowed
            CHECK (status IN ('AVAILABLE', 'MAINTENANCE', 'DISABLED'));
    END IF;
END
$equipment_status_constraint$;

CREATE INDEX IF NOT EXISTS equipments_status_category_name_idx
    ON public.equipments (status, category, name);

COMMIT;
