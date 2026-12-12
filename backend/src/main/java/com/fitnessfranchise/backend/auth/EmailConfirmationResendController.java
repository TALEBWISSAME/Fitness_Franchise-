package com.fitnessfranchise.backend.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@ConditionalOnProperty(name = {"fitness.auth.enabled", "fitness.email-confirmation.enabled"}, havingValue = "true")
class EmailConfirmationResendController {
    private final AccountStore accounts;
    private final EmailConfirmationService confirmation;

    EmailConfirmationResendController(AccountStore accounts, EmailConfirmationService confirmation) {
        this.accounts = accounts;
        this.confirmation = confirmation;
    }

    @PostMapping("/api/auth/confirm-email/resend")
    ResponseEntity<Accepted> resend(@Valid @RequestBody ResendRequest request) {
        accounts.findByEmail(RegistrationRequest.normalizeEmail(request.email()))
                .filter(account -> account.role() == Role.MEMBER)
                .ifPresent(confirmation::resend);
        // Same response for unknown, legacy, verified, throttled and pending accounts.
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(new Accepted(true));
    }

    record ResendRequest(@NotBlank @Email @Size(max = 254) String email) {}
    record Accepted(boolean accepted) {}
}
