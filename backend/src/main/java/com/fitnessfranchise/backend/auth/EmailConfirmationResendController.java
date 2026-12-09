package com.fitnessfranchise.backend.auth;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@ConditionalOnProperty(name = {"fitness.auth.enabled", "fitness.email-confirmation.enabled"}, havingValue = "true")
class EmailConfirmationResendController {
    private final AccountStore accounts;
    private final EmailConfirmationService confirmation;

    EmailConfirmationResendController(AccountStore accounts, EmailConfirmationService confirmation) {
        this.accounts = accounts;
        this.confirmation = confirmation;
    }

    @PostMapping("/api/me/email-confirmation/resend")
    ResponseEntity<Void> resend(Authentication authentication) {
        var account = accounts.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (account.role() != Role.MEMBER) throw new ResponseStatusException(HttpStatus.FORBIDDEN);

        return switch (confirmation.resend(account)) {
            case SENT -> ResponseEntity.noContent().build();
            case TOO_SOON -> ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).build();
            case ALREADY_VERIFIED -> ResponseEntity.status(HttpStatus.CONFLICT).build();
            case DELIVERY_FAILED -> ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        };
    }
}
