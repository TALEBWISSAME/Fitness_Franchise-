-- Apply after tables.sql. Existing account rows are left untouched.
BEGIN;

CREATE TABLE IF NOT EXISTS public.email_confirmations (
    adherent_id BIGINT PRIMARY KEY REFERENCES public.adherents(id) ON DELETE CASCADE,
    token_hash CHAR(64) UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    CHECK ((token_hash IS NULL) = (confirmed_at IS NOT NULL))
);

GRANT SELECT, INSERT, UPDATE ON public.email_confirmations TO fitness_app;

COMMIT;
