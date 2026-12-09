-- Apply after tables.sql and add_email_confirmations.sql.
BEGIN;

DO $legacy_names$
DECLARE
    has_first_name BOOLEAN;
    has_last_name BOOLEAN;
BEGIN
    SELECT EXISTS (SELECT 1 FROM information_schema.columns
                   WHERE table_schema = 'public' AND table_name = 'adherents' AND column_name = 'first_name')
    INTO has_first_name;
    SELECT EXISTS (SELECT 1 FROM information_schema.columns
                   WHERE table_schema = 'public' AND table_name = 'adherents' AND column_name = 'last_name')
    INTO has_last_name;

    ALTER TABLE public.adherents
        ADD COLUMN IF NOT EXISTS first_name TEXT,
        ADD COLUMN IF NOT EXISTS last_name TEXT,
        ADD COLUMN IF NOT EXISTS blocked BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS access_version BIGINT NOT NULL DEFAULT 0;

    IF NOT has_first_name AND EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'adherents' AND column_name = 'prenom') THEN
        UPDATE public.adherents SET first_name = NULLIF(BTRIM(prenom), '')
        WHERE first_name IS NULL AND NULLIF(BTRIM(prenom), '') IS NOT NULL;
    END IF;
    IF NOT has_last_name AND EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'adherents' AND column_name = 'nom') THEN
        UPDATE public.adherents SET last_name = NULLIF(BTRIM(nom), '')
        WHERE last_name IS NULL AND NULLIF(BTRIM(nom), '') IS NOT NULL;
    END IF;
END
$legacy_names$;

COMMIT;
