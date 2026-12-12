package com.fitnessfranchise.backend.auth;

import java.nio.charset.StandardCharsets;
import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
class PasswordResetController {
    private final PasswordResetService reset;
    private final java.net.URI loginUrl;

    PasswordResetController(PasswordResetService reset,
                            @Value("${fitness.email-confirmation.frontend-url}") URI frontendUrl) {
        if (frontendUrl.getHost() == null || frontendUrl.getUserInfo() != null
                || !("http".equals(frontendUrl.getScheme()) || "https".equals(frontendUrl.getScheme()))) {
            throw new IllegalArgumentException("Invalid Fitness Franchise frontend URL");
        }
        this.reset = reset;
        this.loginUrl = UriComponentsBuilder.fromUri(frontendUrl.resolve("/login"))
                .queryParam("password-reset", "success").build().toUri();
    }

    @PostMapping(path = "/api/auth/password-reset/request", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<RequestAccepted> request(@RequestBody(required = false) ResetRequest body) {
        if (body != null && body.email() != null && !body.email().isBlank()) reset.request(body.email());
        return ResponseEntity.accepted().cacheControl(CacheControl.noStore())
                .body(new RequestAccepted(true));
    }

    @GetMapping(path = "/api/auth/password-reset", produces = MediaType.TEXT_HTML_VALUE)
    ResponseEntity<String> showForm(@RequestParam(required = false) String token, CsrfToken csrf) {
        return reset.isPending(token) ? form(HttpStatus.OK, token, csrf, "") : invalid();
    }

    @PostMapping(path = "/api/auth/password-reset", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE,
            produces = MediaType.TEXT_HTML_VALUE)
    ResponseEntity<String> complete(@RequestParam(required = false) String token,
                                    @RequestParam(required = false) String password,
                                    @RequestParam(required = false) String confirmation,
                                    CsrfToken csrf) {
        if (!reset.isPending(token)) return invalid();
        if (!validPassword(password)) {
            return form(HttpStatus.BAD_REQUEST, token, csrf,
                    "Choisissez un mot de passe de 12 a 64 caracteres (72 octets UTF-8 maximum).");
        }
        if (!password.equals(confirmation)) {
            return form(HttpStatus.BAD_REQUEST, token, csrf, "Les deux mots de passe ne correspondent pas.");
        }
        if (!reset.complete(token, password)) return invalid();
        return ResponseEntity.status(HttpStatus.SEE_OTHER).location(loginUrl)
                .cacheControl(CacheControl.noStore()).<String>build();
    }

    private ResponseEntity<String> form(HttpStatus status, String token, CsrfToken csrf, String error) {
        String body = """
                <p>Choisissez un nouveau mot de passe pour votre compte.</p>
                %s
                <form method="post" action="/api/auth/password-reset">
                  <input type="hidden" name="token" value="%s">
                  <input type="hidden" name="%s" value="%s">
                  <label for="password">Nouveau mot de passe</label>
                  <input id="password" name="password" type="password" minlength="12" maxlength="64"
                    autocomplete="new-password" required>
                  <label for="confirmation">Confirmer le mot de passe</label>
                  <input id="confirmation" name="confirmation" type="password" minlength="12" maxlength="64"
                    autocomplete="new-password" required>
                  <button type="submit">Reinitialiser mon mot de passe</button>
                </form>
                """.formatted(error.isBlank() ? "" : "<p role=\"alert\">" + HtmlUtils.htmlEscape(error) + "</p>",
                HtmlUtils.htmlEscape(token), HtmlUtils.htmlEscape(csrf.getParameterName()),
                HtmlUtils.htmlEscape(csrf.getToken()));
        return page(status, "pending", "Reinitialiser le mot de passe", body);
    }

    private ResponseEntity<String> invalid() {
        return page(HttpStatus.BAD_REQUEST, "error", "Lien indisponible",
                "<p>Ce lien est invalide, a expire ou a deja ete utilise. Demandez un nouveau lien de reinitialisation.</p>");
    }

    private ResponseEntity<String> page(HttpStatus status, String state, String title, String body) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .header("Content-Security-Policy", "default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
                .contentType(MediaType.parseMediaType("text/html;charset=UTF-8"))
                .body("""
                        <!doctype html><html lang="fr"><head><meta charset="utf-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1">
                        <link rel="stylesheet" href="/email-confirmation.css">
                        <title>%s - Fitness Franchise</title></head>
                        <body><main class="panel %s"><header>FITNESS FRANCHISE</header>
                          <h1>%s</h1>%s
                        </main></body></html>
                        """.formatted(title, state, title, body));
    }

    private static boolean validPassword(String password) {
        return password != null && password.length() >= 12 && password.length() <= 64
                && password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
    ResponseEntity<RequestAccepted> malformedRequest() {
        return ResponseEntity.accepted().cacheControl(CacheControl.noStore()).body(new RequestAccepted(true));
    }

    record ResetRequest(String email) {}
    record RequestAccepted(boolean accepted) {}
}
