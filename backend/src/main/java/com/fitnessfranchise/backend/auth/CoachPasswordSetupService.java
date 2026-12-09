package com.fitnessfranchise.backend.auth;

import jakarta.mail.MessagingException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class CoachPasswordSetupService {
    private static final Logger LOG = LoggerFactory.getLogger(CoachPasswordSetupService.class);
    private final SecureRandom random = new SecureRandom();
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final JavaMailSender mail;
    private final String sender;
    private final URI setupUrl;
    private final String template;

    CoachPasswordSetupService(JdbcTemplate jdbc, PasswordEncoder encoder, JavaMailSender mail,
                              @Value("${fitness.email-confirmation.from}") String sender,
                              @Value("${fitness.coach-password-setup.url}") URI setupUrl) throws java.io.IOException {
        if (setupUrl.getHost() == null || setupUrl.getUserInfo() != null || setupUrl.getRawQuery() != null
                || setupUrl.getRawFragment() != null
                || !("http".equals(setupUrl.getScheme()) || "https".equals(setupUrl.getScheme()))) {
            throw new IllegalArgumentException("Invalid coach password setup URL");
        }
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.mail = mail;
        this.sender = sender;
        this.setupUrl = setupUrl;
        this.template = new ClassPathResource("mail/coach-password-setup.html")
                .getContentAsString(StandardCharsets.UTF_8);
    }

    @Transactional
    public CoachCreated create(String email, String firstName, String lastName) {
        String normalizedEmail = RegistrationRequest.normalizeEmail(email);
        String normalizedFirstName = firstName.strip();
        String normalizedLastName = lastName.strip();
        String displayName = normalizedFirstName + " " + normalizedLastName;
        String unusablePassword = generateToken();
        CoachCreated created;
        try {
            created = jdbc.queryForObject("""
                    INSERT INTO public.adherents (email, display_name, password_hash, role, first_name, last_name)
                    VALUES (?, ?, ?, 'COACH', ?, ?)
                    RETURNING id, created_at
                    """, (row, index) -> new CoachCreated(row.getLong("id"), normalizedEmail,
                    normalizedFirstName, normalizedLastName, displayName,
                    row.getObject("created_at", LocalDateTime.class)), normalizedEmail, displayName,
                    encoder.encode(unusablePassword), normalizedFirstName, normalizedLastName);
        } catch (DataIntegrityViolationException error) {
            if (isDuplicateEmail(error)) throw new ResponseStatusException(HttpStatus.CONFLICT);
            throw error;
        }

        String token = generateToken();
        jdbc.update("""
                INSERT INTO public.coach_password_setup (adherent_id, token_hash, expires_at)
                VALUES (?, ?, statement_timestamp() + INTERVAL '24 hours')
                """, created.id(), hash(token));
        sendSetupEmail(created.id(), normalizedEmail, token);
        return created;
    }

    public boolean isPending(String token) {
        return validTokenFormat(token) && Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM public.coach_password_setup
                    WHERE token_hash = ? AND expires_at > statement_timestamp())
                """, Boolean.class, hash(token)));
    }

    @Transactional
    public boolean complete(String token, String password) {
        if (!validTokenFormat(token)) return false;
        Long id = jdbc.query("""
                SELECT adherent_id FROM public.coach_password_setup
                WHERE token_hash = ? AND expires_at > statement_timestamp()
                FOR UPDATE
                """, (row, index) -> row.getLong("adherent_id"), hash(token))
                .stream().findFirst().orElse(null);
        if (id == null) return false;
        int updated = jdbc.update("""
                UPDATE public.adherents SET password_hash = ?, access_version = access_version + 1
                WHERE id = ? AND role = 'COACH'
                """, encoder.encode(password), id);
        if (updated != 1) return false;
        jdbc.update("DELETE FROM public.coach_password_setup WHERE adherent_id = ?", id);
        return true;
    }

    private void sendSetupEmail(long id, String email, String token) {
        String link = UriComponentsBuilder.fromUri(setupUrl).queryParam("token", token).build().toUriString();
        try {
            var message = mail.createMimeMessage();
            var content = new MimeMessageHelper(message, StandardCharsets.UTF_8.name());
            content.setFrom(sender);
            content.setTo(email);
            content.setSubject("Définissez votre mot de passe · Fitness Franchise");
            content.setText(template.replace("{{setupUrl}}", HtmlUtils.htmlEscape(link)), true);
            mail.send(message);
        } catch (MessagingException | MailException error) {
            LOG.warn("Échec SMTP pour l’invitation du coach {} ({})", id, error.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Coach invitation email could not be delivered");
        }
    }

    private String generateToken() {
        byte[] secret = new byte[32];
        random.nextBytes(secret);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
    }

    private static boolean validTokenFormat(String token) {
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

    private static boolean isDuplicateEmail(DataIntegrityViolationException error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof java.sql.SQLException sql && "23505".equals(sql.getSQLState())) {
                return true;
            }
        }
        return false;
    }

    public record CoachCreated(long id, String email, String firstName, String lastName, String displayName,
                               LocalDateTime registeredAt) {}
}
