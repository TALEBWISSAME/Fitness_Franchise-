package com.fitnessfranchise.backend.auth;

import java.util.Optional;
import org.springframework.context.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@ConditionalOnProperty(name = "fitness.auth.enabled", havingValue = "true")
public class AccountConfiguration {
    @Bean AccountService accountService(AccountStore store, PasswordEncoder encoder,
                                        Optional<EmailConfirmationService> emailConfirmation,
                                        Optional<MemberAccess> memberAccess, Optional<CoachAccess> coachAccess,
                                        Optional<AdminAccess> adminAccess) {
        return new AccountService(store, encoder, emailConfirmation, memberAccess, coachAccess, adminAccess);
    }
}
