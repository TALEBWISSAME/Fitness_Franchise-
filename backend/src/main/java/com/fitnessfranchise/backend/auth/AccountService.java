package com.fitnessfranchise.backend.auth;

import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

public class AccountService {
    private final AccountStore store;
    private final PasswordEncoder encoder;
    private final Optional<EmailConfirmationService> emailConfirmation;
    private final Optional<MemberAccess> memberAccess;
    private final Optional<CoachAccess> coachAccess;
    private final Optional<AdminAccess> adminAccess;

    public AccountService(AccountStore store, PasswordEncoder encoder,
                          Optional<EmailConfirmationService> emailConfirmation, Optional<MemberAccess> memberAccess,
                          Optional<CoachAccess> coachAccess, Optional<AdminAccess> adminAccess) {
        this.store = store;
        this.encoder = encoder;
        this.emailConfirmation = emailConfirmation;
        this.memberAccess = memberAccess;
        this.coachAccess = coachAccess;
        this.adminAccess = adminAccess;
    }
    @Transactional
    public AccountProfile register(RegistrationRequest request) {
        if (store.findByEmail(request.email()).isPresent()) {
            throw new AccountStore.DuplicateEmailException();
        }
        var account = store.create(request.email(), request.displayName(), encoder.encode(request.password()));
        emailConfirmation.ifPresent(confirmation -> confirmation.prepare(account));
        return AccountProfile.from(account, emailConfirmation.isPresent() ? Boolean.FALSE : null);
    }
    public AccountProfile profile(String email) {
        return personalProfile(store.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Account unavailable")));
    }
    public AccountProfile updateProfile(String email, ProfileUpdateRequest request) {
        return personalProfile(store.updateProfile(RegistrationRequest.normalizeEmail(email),
            request.city(), request.gender(), request.sportObjective()));
    }
    private AccountProfile personalProfile(AccountStore.Account account) {
        Boolean verified = account.role() == Role.MEMBER
                ? emailConfirmation.map(confirmation -> confirmation.verificationStatus(account.id())).orElse(null)
                : null;
        return AccountProfile.from(account, verified);
    }
    public UserDetails loadUserByUsername(String email) {
        var account = store.findByEmail(RegistrationRequest.normalizeEmail(email))
                .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
        if (account.role() == Role.MEMBER && memberAccess.isPresent()) {
            var state = memberAccess.get().find(account.email())
                    .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
            boolean emailAllowed = emailConfirmation.map(confirmation -> confirmation.canLogin(account.id())).orElse(true);
            return new MemberAccess.MemberPrincipal(account, state, emailAllowed);
        }
        if (account.role() == Role.COACH && coachAccess.isPresent()) {
            var state = coachAccess.get().find(account.email())
                    .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
            return new CoachAccess.CoachPrincipal(account, state);
        }
        if (account.role() == Role.ADMIN && adminAccess.isPresent()) {
            if (accountAccessBlocked(account.email())) throw new UsernameNotFoundException("Invalid credentials");
            return new AdminAccess.AdminPrincipal(account);
        }
        return User.withUsername(account.email()).password(account.passwordHash()).roles(account.role().name()).build();
    }

    private boolean accountAccessBlocked(String email) {
        return adminAccess.map(access -> access.isBlocked(email)).orElse(false);
    }
}
