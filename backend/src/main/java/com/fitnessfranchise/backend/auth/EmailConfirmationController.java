package com.fitnessfranchise.backend.auth;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

@RestController
@RequestMapping(path = "/api/auth/confirm-email", produces = MediaType.TEXT_HTML_VALUE)
@ConditionalOnProperty(name = {"fitness.auth.enabled", "fitness.email-confirmation.enabled"}, havingValue = "true")
class EmailConfirmationController {
    private final EmailConfirmationService confirmation;
    private final AccountStore accounts;
    private final String loginUrl;
    private final String resendUrl;

    EmailConfirmationController(EmailConfirmationService confirmation, AccountStore accounts,
                                @Value("${fitness.email-confirmation.frontend-url}") URI frontendUrl) {
        this.confirmation = confirmation;
        this.accounts = accounts;
        if (frontendUrl.getHost() == null || frontendUrl.getUserInfo() != null
                || !("http".equals(frontendUrl.getScheme()) || "https".equals(frontendUrl.getScheme()))) {
            throw new IllegalArgumentException("Invalid Fitness Franchise frontend URL");
        }
        this.loginUrl = HtmlUtils.htmlEscape(frontendUrl.resolve("/login").toASCIIString());
        this.resendUrl = HtmlUtils.htmlEscape(frontendUrl.resolve("/profile?email-confirmation=resend").toASCIIString());
    }

    @GetMapping
    ResponseEntity<String> showForm(@RequestParam(required = false) String token, CsrfToken csrf,
                                    Authentication authentication) {
        if (!confirmation.isPending(token)) return invalidLink(authentication);
        // A mail scanner may open the link. Only a form submission consumes the token.
        return page(HttpStatus.OK, "pending", "✉", "Confirmer votre adresse e-mail", """
                <p>Confirmez que cette adresse e-mail vous appartient.</p>
                <form method="post" action="/api/auth/confirm-email">
                  <input type="hidden" name="token" value="%s">
                  <input type="hidden" name="%s" value="%s">
                  <button type="submit">Confirmer mon adresse e-mail</button>
                </form>
                """.formatted(token, HtmlUtils.htmlEscape(csrf.getParameterName()), HtmlUtils.htmlEscape(csrf.getToken())));
    }

    @PostMapping
    ResponseEntity<String> confirm(@RequestParam(required = false) String token, Authentication authentication) {
        return confirmation.confirm(token)
                ? page(HttpStatus.OK, "success", "✓", "Adresse e-mail confirmée !",
                    "<p>Votre adresse e-mail a été vérifiée. Retrouvez votre espace personnel et poursuivez votre parcours sportif.</p>"
                    + accountLink("Accéder à mon espace"))
                : invalidLink(authentication);
    }

    private ResponseEntity<String> invalidLink(Authentication authentication) {
        boolean showResend = authentication == null || accounts.findByEmail(authentication.getName())
                .filter(account -> account.role() == Role.MEMBER)
                .map(account -> !confirmation.isVerified(account.id())).orElse(false);
        String recovery = showResend
                ? "<a class=\"action resend-action\" href=\"%s\">Renvoyer l’e-mail de confirmation</a>".formatted(resendUrl)
                    + "<a class=\"login-link\" href=\"%s\">Retour à la connexion</a>".formatted(loginUrl)
                : accountLink("Accéder à mon espace");
        return page(HttpStatus.BAD_REQUEST, "error", "!", "Lien de confirmation indisponible",
                "<p>Ce lien est invalide, a expiré ou a déjà été utilisé. Vous pouvez toujours accéder à votre compte.</p>"
                + recovery);
    }

    private String accountLink(String label) {
        return "<a class=\"action\" href=\"%s\">%s</a>".formatted(loginUrl, label);
    }

    private ResponseEntity<String> page(HttpStatus status, String state, String icon, String title, String body) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "strict-origin")
                .header("Content-Security-Policy", "default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
                .contentType(MediaType.parseMediaType("text/html;charset=UTF-8"))
                .body("""
                        <!doctype html>
                        <html lang="fr"><head><meta charset="utf-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1">
                        <link rel="stylesheet" href="/email-confirmation.css">
                        <title>%s · Fitness Franchise</title></head>
                        <body><main class="panel %s">
                          <header>FITNESS FRANCHISE</header>
                          <div class="state-icon" aria-hidden="true">%s</div>
                          <h1>%s</h1>
                          %s
                        </main></body></html>
                        """.formatted(title, state, icon, title, body));
    }
}
