-- Apply after tables.sql and add_member_account_management.sql.
-- Raw reset tokens are never stored; active sessions are revoked on completion.
BEGIN;

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
    adherent_id BIGINT PRIMARY KEY REFERENCES public.adherents(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.password_reset_tokens TO fitness_app;

COMMIT;
