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
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriComponentsBuilder;

@Service
@ConditionalOnProperty(name = {"fitness.auth.enabled", "fitness.email-confirmation.enabled"}, havingValue = "true")
class EmailConfirmationService {
    enum ResendResult { SENT, TOO_SOON, ALREADY_VERIFIED, DELIVERY_FAILED }

    private static final Logger LOG = LoggerFactory.getLogger(EmailConfirmationService.class);
    private final SecureRandom random = new SecureRandom();
    private final JdbcTemplate jdbc;
    private final JavaMailSender mail;
    private final String sender;
    private final URI confirmationUrl;
    private final String template;

    EmailConfirmationService(JdbcTemplate jdbc, JavaMailSender mail,
                             @Value("${fitness.email-confirmation.from}") String sender,
                             @Value("${fitness.email-confirmation.url}") URI confirmationUrl) throws IOException {
        if (confirmationUrl.getHost() == null || confirmationUrl.getUserInfo() != null
                || confirmationUrl.getRawQuery() != null || confirmationUrl.getRawFragment() != null
                || !("http".equals(confirmationUrl.getScheme()) || "https".equals(confirmationUrl.getScheme()))) {
            throw new IllegalArgumentException("Invalid email confirmation URL");
        }
        this.jdbc = jdbc;
        this.mail = mail;
        this.sender = sender;
        this.confirmationUrl = confirmationUrl;
        this.template = new ClassPathResource("mail/email-confirmation.html")
                .getContentAsString(StandardCharsets.UTF_8);
    }

    void prepare(AccountStore.Account account) {
        String token = generateToken();
        issueToken(account.id(), token);

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                send(account.id(), account.email(), token);
            }
        });
    }

    ResendResult resend(AccountStore.Account account) {
        String token = generateToken();
        if (!issueToken(account.id(), token)) {
            return isVerified(account.id()) ? ResendResult.ALREADY_VERIFIED : ResendResult.TOO_SOON;
        }
        return send(account.id(), account.email(), token) ? ResendResult.SENT : ResendResult.DELIVERY_FAILED;
    }

    private String generateToken() {
        byte[] secret = new byte[32];
        random.nextBytes(secret);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
    }

    private boolean issueToken(Long accountId, String token) {
        // Every issuance uses the same lifetime, so comparing expiries also compares issuance times.
        return jdbc.update("""
                INSERT INTO public.email_confirmations AS current_token (adherent_id, token_hash, expires_at)
                VALUES (?, ?, statement_timestamp() + INTERVAL '24 hours')
                ON CONFLICT (adherent_id) DO UPDATE
                SET token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at
                WHERE current_token.confirmed_at IS NULL
                    AND current_token.expires_at <= EXCLUDED.expires_at - INTERVAL '60 seconds'
                """, accountId, hash(token)) == 1;
    }

    boolean confirm(String token) {
        return isTokenFormatValid(token) && jdbc.update("""
                UPDATE public.email_confirmations
                SET confirmed_at = statement_timestamp(), token_hash = NULL
                WHERE token_hash = ? AND expires_at > statement_timestamp() AND confirmed_at IS NULL
                """, hash(token)) == 1;
    }

    boolean isVerified(Long accountId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM public.email_confirmations
                    WHERE adherent_id = ? AND confirmed_at IS NOT NULL)
                """, Boolean.class, accountId));
    }

    boolean isPending(String token) {
        return isTokenFormatValid(token) && Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM public.email_confirmations
                    WHERE token_hash = ? AND expires_at > statement_timestamp() AND confirmed_at IS NULL)
                """, Boolean.class, hash(token)));
    }

    private static boolean isTokenFormatValid(String token) {
        return token != null && token.matches("[A-Za-z0-9_-]{43}");
    }

    private boolean send(Long accountId, String email, String token) {
        String link = UriComponentsBuilder.fromUri(confirmationUrl).queryParam("token", token).build().toUriString();
        try {
            var message = mail.createMimeMessage();
            var content = new MimeMessageHelper(message, StandardCharsets.UTF_8.name());
            content.setFrom(sender);
            content.setTo(email);
            content.setSubject("Confirmez votre adresse e-mail · Fitness Franchise");
            content.setText(template.replace("{{confirmationUrl}}", HtmlUtils.htmlEscape(link)), true);
            mail.send(message);
            return true;
        } catch (MessagingException | MailException error) {
            LOG.warn("Échec SMTP pour la confirmation du compte {} ({})", accountId, error.getClass().getSimpleName());
            return false;
        }
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 unavailable", error);
        }
    }
}
