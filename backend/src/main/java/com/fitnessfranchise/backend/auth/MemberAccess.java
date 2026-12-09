package com.fitnessfranchise.backend.auth;

import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.User;
import org.springframework.stereotype.Component;

@Component
public class MemberAccess {
    private final JdbcTemplate jdbc;

    public MemberAccess(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    Optional<State> find(String email) {
        return jdbc.query("""
                SELECT id, blocked, access_version FROM public.adherents
                WHERE LOWER(email) = ? AND role = 'MEMBER'
                """, (row, index) -> new State(row.getLong("id"), row.getBoolean("blocked"),
                    row.getLong("access_version")), RegistrationRequest.normalizeEmail(email))
                .stream().findFirst();
    }

    public boolean isSessionCurrent(Authentication authentication) {
        return find(authentication.getName()).filter(state -> !state.blocked()).map(state ->
                authentication.getPrincipal() instanceof MemberPrincipal principal
                        ? principal.accountId == state.id() && principal.accessVersion == state.version()
                        : state.version() == 0).orElse(false);
    }

    record State(long id, boolean blocked, long version) {}

    static final class MemberPrincipal extends User {
        private final long accountId;
        private final long accessVersion;

        MemberPrincipal(AccountStore.Account account, State state) {
            super(account.email(), account.passwordHash(), !state.blocked(), true, true, true,
                    org.springframework.security.core.authority.AuthorityUtils.createAuthorityList("ROLE_MEMBER"));
            accountId = state.id();
            accessVersion = state.version();
        }
    }
}
