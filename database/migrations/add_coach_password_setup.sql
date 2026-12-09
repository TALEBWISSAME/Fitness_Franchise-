-- Apply after add_member_account_management.sql.
-- Pending coach invitations are stored as hashes and expire after a bounded lifetime.
BEGIN;

CREATE TABLE IF NOT EXISTS public.coach_password_setup (
    adherent_id BIGINT PRIMARY KEY REFERENCES public.adherents(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CHECK (token_hash ~ '^[a-f0-9]{64}$')
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.coach_password_setup TO fitness_app;

COMMIT;
