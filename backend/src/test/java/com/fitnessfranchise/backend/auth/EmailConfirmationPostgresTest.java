package com.fitnessfranchise.backend.auth;

import com.icegreen.greenmail.util.GreenMail;
import com.icegreen.greenmail.util.ServerSetup;
import jakarta.mail.internet.MimeMessage;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "fitness.auth.enabled=true",
    "fitness.email-confirmation.enabled=true",
    "fitness.email-confirmation.from=no-reply@fitness.example.test",
    "fitness.email-confirmation.url=http://localhost:8080/api/auth/confirm-email",
    "spring.mail.host=127.0.0.1",
    "spring.mail.properties.mail.smtp.auth=false",
    "spring.mail.properties.mail.smtp.starttls.enable=false",
    "spring.mail.properties.mail.smtp.starttls.required=false",
    "spring.datasource.url=${W01_TEST_DB_URL}",
    "spring.datasource.username=${W01_TEST_DB_USERNAME}",
    "spring.datasource.password=${W01_TEST_DB_PASSWORD}"})
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named = "RUN_W01_POSTGRES_TESTS", matches = "true")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_URL",
    matches = "jdbc:postgresql://[^/]+/fitness_franchise_w01_test(?:\\?.*)?")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_USERNAME", matches = ".+")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_PASSWORD", matches = ".+")
class EmailConfirmationPostgresTest {
    private static final String PATH = "/api/auth/confirm-email";
    private static final String RESEND = "/api/auth/confirm-email/resend";
    private static final GreenMail SMTP = new GreenMail(new ServerSetup(0, "127.0.0.1", "smtp"));
    private final List<String> testEmails = new ArrayList<>();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired TransactionTemplate transactions;
    @MockitoSpyBean JavaMailSender sender;

    @DynamicPropertySource
    static void smtpPort(DynamicPropertyRegistry registry) {
        SMTP.start();
        registry.add("spring.mail.port", () -> SMTP.getSmtp().getPort());
    }

    @AfterAll static void stopSmtp() { SMTP.stop(); }

    @AfterEach void cleanUp() throws Exception {
        for (String email : testEmails) jdbc.update("DELETE FROM public.adherents WHERE email = ?", email);
        SMTP.purgeEmailFromAllMailboxes();
    }

    @Test void registrationDeliversHtmlAndConfirmationRequiresCsrfAndWorksOnlyOnce() throws Exception {
        String email = newEmail();
        register(email).andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("MEMBER")).andExpect(jsonPath("$.emailVerified").value(false))
                .andExpect(jsonPath("$.token").doesNotExist());
        mvc.perform(post("/api/auth/login").with(csrf()).param("email", email)
                .param("password", "example-password")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
        MimeMessage message = receivedMessage(email);
        assertThat(message.getSubject()).contains("Confirmez votre adresse e-mail");
        assertThat(message.isMimeType("text/html")).isTrue();
        String html = (String) message.getContent();
        assertThat(html).contains("Confirmer mon adresse e-mail", "#141414", "#ff6900", "#ffffff");
        String token = tokenFrom(html);
        assertThat(jdbc.queryForObject("""
                SELECT token_hash FROM public.email_confirmations
                JOIN public.adherents ON adherents.id = email_confirmations.adherent_id
                WHERE email = ?
                """, String.class, email)).matches("[a-f0-9]{64}").isNotEqualTo(token);

        var landing = mvc.perform(get(PATH).param("token", token)).andExpect(status().isOk())
                .andExpect(header().string("Referrer-Policy", "strict-origin"))
                .andExpect(content().string(containsString("Confirmer mon adresse e-mail")))
                .andReturn();
        mvc.perform(post(PATH).param("token", token)).andExpect(status().isForbidden());
        var csrfField = Pattern.compile("name=\"_csrf\" value=\"([^\"]+)\"")
                .matcher(landing.getResponse().getContentAsString());
        assertThat(csrfField.find()).isTrue();
        mvc.perform(post(PATH).session((MockHttpSession) landing.getRequest().getSession(false))
                .param("token", token).param("_csrf", csrfField.group(1)))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Adresse e-mail confirmée !")))
                .andExpect(content().string(containsString("http://localhost:5173/login")));
        var memberSession = login(email);
        mvc.perform(get("/api/me").session(memberSession))
                .andExpect(jsonPath("$.emailVerified").value(true));
        mvc.perform(put("/api/me").session(memberSession).with(csrf()).contentType("application/json")
                .content("{\"city\":\"Paris\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.emailVerified").value(true));
        mvc.perform(get(PATH).param("token", token)).andExpect(status().isBadRequest())
                .andExpect(content().string(containsString("Lien de confirmation indisponible")));
        mvc.perform(post(PATH).with(csrf()).param("token", token)).andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM public.email_confirmations
                JOIN public.adherents ON adherents.id = email_confirmations.adherent_id
                WHERE email = ? AND confirmed_at IS NOT NULL AND token_hash IS NULL
                """, Long.class, email)).isEqualTo(1L);
    }

    @Test void distinctRegistrationsUseDistinctTokensAndExpiredOrUnknownTokensFail() throws Exception {
        String first = newEmail();
        String second = newEmail();
        register(first).andExpect(status().isCreated());
        register(second).andExpect(status().isCreated());
        String firstToken = tokenFrom((String) receivedMessage(first).getContent());
        String secondToken = tokenFrom((String) receivedMessage(second).getContent());
        assertThat(firstToken).isNotEqualTo(secondToken);
        jdbc.update("""
                UPDATE public.email_confirmations SET expires_at = statement_timestamp() - INTERVAL '1 second'
                WHERE adherent_id = (SELECT id FROM public.adherents WHERE email = ?)
                """, first);
        mvc.perform(post(PATH).with(csrf()).param("token", firstToken)).andExpect(status().isBadRequest());
        mvc.perform(get(PATH).param("token", firstToken)).andExpect(status().isBadRequest());
        mvc.perform(get(PATH).param("token", "A".repeat(43))).andExpect(status().isBadRequest());
        mvc.perform(post(PATH).with(csrf()).param("token", "A".repeat(43))).andExpect(status().isBadRequest());
        mvc.perform(post(PATH).with(csrf()).param("token", secondToken)).andExpect(status().isOk());
    }

    @Test void existingMemberWithoutConfirmationCanStillSignIn() throws Exception {
        String email = newEmail();
        jdbc.update("""
                INSERT INTO public.adherents (email, display_name, password_hash)
                VALUES (?, 'Ancien compte', ?)
                """, email, encoder.encode("example-password"));
        mvc.perform(get("/api/me").session(login(email))).andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test void unauthenticatedResendDeliversNewLinkInvalidatesOldLinkAndEnforcesCooldown() throws Exception {
        String email = newEmail();
        register(email).andExpect(status().isCreated());
        String oldToken = tokenFrom((String) receivedMessage(email).getContent());
        mvc.perform(post(RESEND).with(csrf()).contentType("application/json")
                .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted()).andExpect(jsonPath("$.accepted").value(true));
        assertThat(SMTP.getReceivedMessages()).hasSize(1);
        jdbc.update("""
                UPDATE public.email_confirmations SET expires_at = statement_timestamp() + INTERVAL '23 hours 58 minutes'
                WHERE adherent_id = (SELECT id FROM public.adherents WHERE email = ?)
                """, email);
        mvc.perform(post(RESEND).with(csrf()).contentType("application/json")
                .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted()).andExpect(jsonPath("$.accepted").value(true));
        var messages = SMTP.getReceivedMessages();
        assertThat(messages).hasSize(2);
        assertThat(messages[1].getAllRecipients()[0].toString()).isEqualTo(email);
        String newToken = tokenFrom((String) messages[1].getContent());
        assertThat(newToken).isNotEqualTo(oldToken);
        mvc.perform(post(RESEND).with(csrf()).contentType("application/json")
                .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted());
        assertThat(SMTP.getReceivedMessages()).hasSize(2);
        mvc.perform(post(RESEND).with(csrf()).contentType("application/json")
                .content("{\"email\":\"unknown@example.test\"}"))
                .andExpect(status().isAccepted()).andExpect(jsonPath("$.accepted").value(true));
        mvc.perform(get(PATH).param("token", oldToken)).andExpect(status().isBadRequest())
                .andExpect(content().string(containsString("/profile?email-confirmation=resend")));
        mvc.perform(post(PATH).with(csrf()).param("token", oldToken)).andExpect(status().isBadRequest());
        mvc.perform(post(PATH).with(csrf()).param("token", newToken)).andExpect(status().isOk());
        var memberSession = login(email);
        mvc.perform(get("/api/me").session(memberSession)).andExpect(jsonPath("$.emailVerified").value(true));
        mvc.perform(get(PATH).session(memberSession).param("token", oldToken)).andExpect(status().isBadRequest())
                .andExpect(content().string(org.hamcrest.Matchers.not(containsString("/profile?email-confirmation=resend"))));
        assertThat(SMTP.getReceivedMessages()).hasSize(2);
    }

    @Test void unauthenticatedResendRequiresCsrfAndHidesDeliveryFailure() throws Exception {
        String email = newEmail();
        register(email).andExpect(status().isCreated());
        jdbc.update("""
                UPDATE public.email_confirmations SET expires_at = statement_timestamp() + INTERVAL '23 hours 58 minutes'
                WHERE adherent_id = (SELECT id FROM public.adherents WHERE email = ?)
                """, email);
        mvc.perform(post(RESEND).contentType("application/json").content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isForbidden());
        doThrow(new MailSendException("Test SMTP failure")).when(sender).send(any(MimeMessage.class));
        mvc.perform(post(RESEND).with(csrf()).contentType("application/json")
                .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted()).andExpect(jsonPath("$.accepted").value(true));
        assertThat(SMTP.getReceivedMessages()).isEmpty();
    }

    @Autowired org.springframework.security.crypto.password.PasswordEncoder encoder;

    private MockHttpSession login(String email) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf())
                .param("email", email).param("password", "example-password"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    @Test void smtpFailurePreservesCommittedAccountAndDuplicateDoesNotSendAgain() throws Exception {
        String email = newEmail();
        doThrow(new MailSendException("Test SMTP failure")).when(sender).send(any(MimeMessage.class));
        register(email).andExpect(status().isCreated());
        register(email).andExpect(status().isConflict());
        assertThat(SMTP.getReceivedMessages()).isEmpty();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.adherents WHERE email = ?",
                Long.class, email)).isEqualTo(1L);
    }

    @Test void rolledBackRegistrationDoesNotSend() {
        String email = newEmail();
        transactions.executeWithoutResult(transaction -> {
            try {
                register(email).andExpect(status().isCreated());
            } catch (Exception error) {
                throw new AssertionError(error);
            }
            transaction.setRollbackOnly();
        });
        assertThat(SMTP.getReceivedMessages()).isEmpty();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.adherents WHERE email = ?",
                Long.class, email)).isZero();
    }

    private String newEmail() {
        String email = "confirmation-" + UUID.randomUUID() + "@example.test";
        testEmails.add(email);
        return email;
    }

    private ResultActions register(String email) throws Exception {
        return mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
                .content("""
                        {"email":"%s","password":"example-password","displayName":"Compte test"}
                        """.formatted(email)));
    }

    private MimeMessage receivedMessage(String email) throws Exception {
        for (var message : SMTP.getReceivedMessages()) {
            if (message.getAllRecipients()[0].toString().equals(email)) return message;
        }
        throw new AssertionError("No email delivered to test recipient");
    }

    private String tokenFrom(String html) {
        var match = Pattern.compile("http://localhost:8080/api/auth/confirm-email\\?token=([A-Za-z0-9_-]{43})")
                .matcher(html);
        assertThat(match.find()).isTrue();
        return match.group(1);
    }
}
