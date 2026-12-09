-- Apply after tables.sql. Existing account roles are preserved.
BEGIN;

DO $adherent_roles$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.adherents'::regclass
          AND conname = 'adherents_role_allowed'
    ) THEN
        ALTER TABLE public.adherents
            ADD CONSTRAINT adherents_role_allowed
            CHECK (role IN ('MEMBER', 'COACH', 'ADMIN'));
    END IF;
END
$adherent_roles$;

COMMIT;
