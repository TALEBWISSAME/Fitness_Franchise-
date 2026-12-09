package com.fitnessfranchise.backend.auth;

import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;
import org.springframework.stereotype.Component;

@Component
public class CoachAccess {
    private final JdbcTemplate jdbc;

    public CoachAccess(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    Optional<State> find(String email) {
        return jdbc.query("""
                SELECT a.id, a.blocked, a.access_version,
                    EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id = a.id) AS setup_pending
                FROM public.adherents a
                WHERE LOWER(a.email) = ? AND a.role = 'COACH'
                """, (row, index) -> new State(row.getLong("id"), row.getBoolean("blocked"),
                    row.getLong("access_version"), row.getBoolean("setup_pending")),
                RegistrationRequest.normalizeEmail(email)).stream().findFirst();
    }

    public boolean isSessionCurrent(Authentication authentication) {
        return find(authentication.getName()).filter(state -> !state.blocked() && !state.setupPending())
                .map(state -> authentication.getPrincipal() instanceof CoachPrincipal principal
                        ? principal.accountId == state.id() && principal.accessVersion == state.version()
                        : state.version() == 0)
                .orElse(false);
    }

    record State(long id, boolean blocked, long version, boolean setupPending) {}

    static final class CoachPrincipal extends User {
        private final long accountId;
        private final long accessVersion;

        CoachPrincipal(AccountStore.Account account, State state) {
            super(account.email(), account.passwordHash(), !state.blocked() && !state.setupPending(),
                    true, true, true, AuthorityUtils.createAuthorityList("ROLE_COACH"));
            accountId = state.id();
            accessVersion = state.version();
        }
    }
}
