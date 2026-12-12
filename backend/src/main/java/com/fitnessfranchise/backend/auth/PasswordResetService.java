package com.fitnessfranchise.backend.auth;

import jakarta.mail.MessagingException;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriComponentsBuilder;

@Service
class PasswordResetService {
    private static final Logger LOG = LoggerFactory.getLogger(PasswordResetService.class);
    private final SecureRandom random = new SecureRandom();
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final JavaMailSender mail;
    private final String sender;
    private final URI resetUrl;
    private final String template;

    PasswordResetService(JdbcTemplate jdbc, PasswordEncoder encoder, JavaMailSender mail,
                         @Value("${fitness.email-confirmation.from}") String sender,
                         @Value("${fitness.password-reset.url}") URI resetUrl) throws IOException {
        if (resetUrl.getHost() == null || resetUrl.getUserInfo() != null || resetUrl.getRawQuery() != null
                || resetUrl.getRawFragment() != null
                || !("http".equals(resetUrl.getScheme()) || "https".equals(resetUrl.getScheme()))) {
            throw new IllegalArgumentException("Invalid password reset URL");
        }
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.mail = mail;
        this.sender = sender;
        this.resetUrl = resetUrl;
        this.template = new ClassPathResource("mail/password-reset.html")
                .getContentAsString(StandardCharsets.UTF_8);
    }

    /** Always returns the same result to prevent account enumeration. */
    void request(String email) {
        String normalized = RegistrationRequest.normalizeEmail(email);
        if (normalized == null || normalized.length() > 254 || !normalized.matches("[^\\s@]+@[^\\s@]+")) return;
        var matches = jdbc.query("""
                SELECT a.id, a.email FROM public.adherents a
                WHERE LOWER(a.email) = ?
                    AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id = a.id)
                """, (row, index) -> new AccountEmail(row.getLong("id"), row.getString("email")), normalized);
        if (matches.isEmpty()) return;
        AccountEmail account = matches.getFirst();
        String token = generateToken();
        if (!issueToken(account.id(), token)) return;
        send(account.id(), account.email(), token);
    }

    boolean isPending(String token) {
        return validToken(token) && Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM public.password_reset_tokens
                    WHERE token_hash = ? AND expires_at > statement_timestamp())
                """, Boolean.class, hash(token)));
    }

    @Transactional
    boolean complete(String token, String password) {
        if (!validToken(token)) return false;
        Long accountId = jdbc.query("""
                SELECT adherent_id FROM public.password_reset_tokens
                WHERE token_hash = ? AND expires_at > statement_timestamp()
                FOR UPDATE
                """, (row, index) -> row.getLong("adherent_id"), hash(token))
                .stream().findFirst().orElse(null);
        if (accountId == null) return false;
        int changed = jdbc.update("""
                UPDATE public.adherents SET password_hash = ?, access_version = access_version + 1
                WHERE id = ? AND NOT EXISTS (
                    SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id = public.adherents.id)
                """, encoder.encode(password), accountId);
        if (changed != 1) return false;
        jdbc.update("DELETE FROM public.password_reset_tokens WHERE adherent_id = ?", accountId);
        return true;
    }

    private boolean issueToken(long accountId, String token) {
        // Reissuing is throttled for one minute; the raw token is never stored.
        return jdbc.update("""
                INSERT INTO public.password_reset_tokens AS current_token (adherent_id, token_hash, expires_at)
                VALUES (?, ?, statement_timestamp() + INTERVAL '1 hour')
                ON CONFLICT (adherent_id) DO UPDATE
                SET token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at
                WHERE current_token.expires_at <= EXCLUDED.expires_at - INTERVAL '1 minute'
                """, accountId, hash(token)) == 1;
    }

    private void send(long id, String email, String token) {
        String link = UriComponentsBuilder.fromUri(resetUrl).queryParam("token", token).build().toUriString();
        try {
            var message = mail.createMimeMessage();
            var content = new MimeMessageHelper(message, StandardCharsets.UTF_8.name());
            content.setFrom(sender);
            content.setTo(email);
            content.setSubject("Reinitialisez votre mot de passe - Fitness Franchise");
            content.setText(template.replace("{{resetUrl}}", HtmlUtils.htmlEscape(link)), true);
            mail.send(message);
        } catch (MessagingException | MailException error) {
            // Keep the public response indistinguishable from unknown accounts and avoid logging the address.
            Throwable cause = error;
            while (cause.getCause() != null && cause.getCause() != cause) cause = cause.getCause();
            LOG.warn("SMTP failure while processing password reset (account {}, error {}, cause {})", id,
                    error.getClass().getSimpleName(), cause.getClass().getSimpleName());
        }
    }

    private String generateToken() {
        byte[] secret = new byte[32];
        random.nextBytes(secret);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
    }

    private static boolean validToken(String token) {
        return token != null && token.matches("[A-Za-z0-9_-]{43}");
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 unavailable", error);
        }
    }

    private record AccountEmail(long id, String email) {}
}
