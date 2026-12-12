package com.fitnessfranchise.backend.auth;

import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.User;
import org.springframework.stereotype.Component;

@Component
public class MemberAccess {
    private final JdbcTemplate jdbc;
    private final Optional<EmailConfirmationService> emailConfirmation;

    public MemberAccess(JdbcTemplate jdbc, Optional<EmailConfirmationService> emailConfirmation) {
        this.jdbc = jdbc;
        this.emailConfirmation = emailConfirmation;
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
        return find(authentication.getName()).filter(state -> !state.blocked())
                .filter(state -> emailConfirmation.map(service -> service.canLogin(state.id())).orElse(true)).map(state ->
                authentication.getPrincipal() instanceof MemberPrincipal principal
                        ? principal.accountId == state.id() && principal.accessVersion == state.version()
                        : state.version() == 0).orElse(false);
    }

    record State(long id, boolean blocked, long version) {}

    static final class MemberPrincipal extends User {
        private final long accountId;
        private final long accessVersion;

        MemberPrincipal(AccountStore.Account account, State state, boolean emailAllowed) {
            super(account.email(), account.passwordHash(), !state.blocked() && emailAllowed, true, true, true,
                    org.springframework.security.core.authority.AuthorityUtils.createAuthorityList("ROLE_MEMBER"));
            accountId = state.id();
            accessVersion = state.version();
        }
    }
}
