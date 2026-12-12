package com.fitnessfranchise.backend.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;
import org.springframework.stereotype.Component;

@Component
public class AdminAccess {
    private final JdbcTemplate jdbc;
    public AdminAccess(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    State find(String email) {
        return jdbc.query("""
                SELECT id, blocked, access_version FROM public.adherents
                WHERE LOWER(email) = ? AND role = 'ADMIN'
                """, (row, index) -> new State(row.getLong("id"), row.getBoolean("blocked"),
                row.getLong("access_version")), RegistrationRequest.normalizeEmail(email))
                .stream().findFirst().orElse(null);
    }

    boolean isBlocked(String email) {
        State state = find(email);
        return state == null || state.blocked();
    }

    public boolean isSessionCurrent(Authentication authentication) {
        State state = find(authentication.getName());
        return state != null && !state.blocked()
                && authentication.getPrincipal() instanceof AdminPrincipal principal
                && principal.accountId == state.id() && principal.accessVersion == state.version();
    }

    record State(long id, boolean blocked, long version) {}

    static final class AdminPrincipal extends User {
        private final long accountId;
        private final long accessVersion;
        AdminPrincipal(AccountStore.Account account) {
            super(account.email(), account.passwordHash(), true, true, true, true,
                    AuthorityUtils.createAuthorityList("ROLE_ADMIN"));
            accountId = account.id();
            accessVersion = account.accessVersion();
        }
    }
}
