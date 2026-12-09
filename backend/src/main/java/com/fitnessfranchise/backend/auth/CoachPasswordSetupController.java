package com.fitnessfranchise.backend.auth;

import java.nio.charset.StandardCharsets;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

@RestController
@RequestMapping(path = "/api/auth/set-coach-password", produces = MediaType.TEXT_HTML_VALUE)
@ConditionalOnProperty(name = "fitness.auth.enabled", havingValue = "true")
class CoachPasswordSetupController {
    private final CoachPasswordSetupService setup;

    CoachPasswordSetupController(CoachPasswordSetupService setup) {
        this.setup = setup;
    }

    @GetMapping
    ResponseEntity<String> showForm(@RequestParam(required = false) String token, CsrfToken csrf) {
        return setup.isPending(token)
                ? form(HttpStatus.OK, token, csrf, "")
                : invalid();
    }

    @PostMapping(consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    ResponseEntity<String> complete(@RequestParam(required = false) String token,
                                    @RequestParam(required = false) String password,
                                    @RequestParam(required = false) String confirmation,
                                    CsrfToken csrf) {
        if (!setup.isPending(token)) return invalid();
        if (!validPassword(password)) {
            return form(HttpStatus.BAD_REQUEST, token, csrf,
                    "Choisissez un mot de passe de 12 à 64 caractères (72 octets UTF-8 maximum).");
        }
        if (!password.equals(confirmation)) {
            return form(HttpStatus.BAD_REQUEST, token, csrf, "Les deux mots de passe ne correspondent pas.");
        }
        return setup.complete(token, password)
                ? page(HttpStatus.OK, "success", "Mot de passe défini",
                    "<p>Votre compte coach est activé. Vous pouvez maintenant vous connecter.</p>")
                : invalid();
    }

    private ResponseEntity<String> form(HttpStatus status, String token, CsrfToken csrf, String error) {
        String body = """
                <p>Choisissez un mot de passe pour activer votre compte coach.</p>
                %s
                <form method="post" action="/api/auth/set-coach-password">
                  <input type="hidden" name="token" value="%s">
                  <input type="hidden" name="%s" value="%s">
                  <label for="password">Mot de passe</label>
                  <input id="password" name="password" type="password" minlength="12" maxlength="64"
                    autocomplete="new-password" required>
                  <label for="confirmation">Confirmer le mot de passe</label>
                  <input id="confirmation" name="confirmation" type="password" minlength="12" maxlength="64"
                    autocomplete="new-password" required>
                  <button type="submit">Activer mon compte</button>
                </form>
                """.formatted(error.isBlank() ? "" : "<p role=\"alert\">" + HtmlUtils.htmlEscape(error) + "</p>",
                HtmlUtils.htmlEscape(token), HtmlUtils.htmlEscape(csrf.getParameterName()),
                HtmlUtils.htmlEscape(csrf.getToken()));
        return page(status, "pending", "Définir votre mot de passe", body);
    }

    private ResponseEntity<String> invalid() {
        return page(HttpStatus.BAD_REQUEST, "error", "Invitation indisponible",
                "<p>Ce lien est invalide, a expiré ou a déjà été utilisé. Demandez une nouvelle invitation à l’administrateur.</p>");
    }

    private ResponseEntity<String> page(HttpStatus status, String state, String title, String body) {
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
                          <div class="state-icon" aria-hidden="true">●</div>
                          <h1>%s</h1>
                          %s
                        </main></body></html>
                        """.formatted(title, state, title, body));
    }

    private static boolean validPassword(String password) {
        return password != null && password.length() >= 12 && password.length() <= 64
                && password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
}
