package com.fitnessfranchise.backend.admin;

import com.icegreen.greenmail.util.GreenMail;
import com.icegreen.greenmail.util.ServerSetup;
import jakarta.mail.internet.MimeMessage;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "fitness.auth.enabled=true",
    "fitness.email-confirmation.enabled=false",
    "fitness.email-confirmation.from=no-reply@fitness.example.test",
    "fitness.coach-password-setup.url=http://localhost:8080/api/auth/set-coach-password",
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
class AdminCoachPostgresIntegrationTest {
    private static final String PATH = "/api/admin/coaches";
    private static final String PASSWORD_SETUP = "/api/auth/set-coach-password";
    private static final String NEW_PASSWORD = "coach-secure-example-password";
    private static final GreenMail SMTP = new GreenMail(new ServerSetup(0, "127.0.0.1", "smtp"));
    private final List<String> testEmails = new ArrayList<>();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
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

    @Test void adminCreatesCoachWithOneTimePasswordSetupAndRoleScopedManagement() throws Exception {
        String email = newEmail();
        String memberActor = newEmail();
        String coachActor = newEmail();
        persistActor(memberActor, "MEMBER");
        persistActor(coachActor, "COACH");
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        for (String role : List.of("MEMBER", "COACH")) {
            String actorEmail = role.equals("COACH") ? coachActor : memberActor;
            mvc.perform(get(PATH).with(user(actorEmail).roles(role))).andExpect(status().isForbidden());
            mvc.perform(post(PATH).with(user(actorEmail).roles(role)).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(createBody(email, "Nora", "Martin"))).andExpect(status().isForbidden());
        }
        mvc.perform(post(PATH).with(user("admin").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content(createBody(email, "Nora", "Martin")))
                .andExpect(status().isForbidden());

        var created = mvc.perform(post(PATH).with(user("admin").roles("ADMIN")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(createBody(email, "Nora", "Martin")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.firstName").value("Nora"))
                .andExpect(jsonPath("$.lastName").value("Martin"))
                .andExpect(jsonPath("$.role").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.token").doesNotExist())
                .andReturn();
        long id = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(created.getResponse().getContentAsString()).get("id").asLong();
        assertThat(jdbc.queryForObject("SELECT role FROM public.adherents WHERE id = ?", String.class, id))
                .isEqualTo("COACH");
        String storedHash = jdbc.queryForObject("SELECT password_hash FROM public.adherents WHERE id = ?",
                String.class, id);
        assertThat(storedHash).startsWith("$2").doesNotContain(NEW_PASSWORD);
        assertThat(jdbc.queryForObject("SELECT token_hash FROM public.coach_password_setup WHERE adherent_id = ?",
                String.class, id)).matches("[a-f0-9]{64}");

        MimeMessage message = receivedMessage(email);
        assertThat(message.getSubject()).contains("Définissez votre mot de passe");
        assertThat(message.isMimeType("text/html")).isTrue();
        String html = (String) message.getContent();
        assertThat(html).contains("expirera dans 24 heures", "Définir mon mot de passe");
        String token = tokenFrom(html);
        assertThat(jdbc.queryForObject("SELECT token_hash FROM public.coach_password_setup WHERE adherent_id = ?",
                String.class, id)).isNotEqualTo(token);

        var admin = user("admin").roles("ADMIN");
        mvc.perform(get(PATH).with(admin).param("search", email).param("status", "ACTIVE"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.matching").value(1))
                .andExpect(jsonPath("$.coaches[0].email").value(email))
                .andExpect(jsonPath("$.coaches[0].blocked").value(false))
                .andExpect(jsonPath("$.coaches[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$.coaches[0].tokenHash").doesNotExist())
                .andExpect(jsonPath("$.coaches[0].city").doesNotExist())
                .andExpect(jsonPath("$.stats.total").isNumber())
                .andExpect(jsonPath("$.stats.active").isNumber())
                .andExpect(jsonPath("$.stats.blocked").isNumber())
                .andExpect(jsonPath("$.stats.recent").isNumber());
        mvc.perform(get(PATH).with(admin).param("search", email).param("status", "BLOCKED"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.matching").value(0));
        mvc.perform(post(PATH).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(createBody(email.toUpperCase(java.util.Locale.ROOT), "Nora", "Martin")))
                .andExpect(status().isConflict());
        mvc.perform(post(PATH).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + newEmail() + "\",\"firstName\":\"A\",\"lastName\":\"B\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());

        var setupPage = mvc.perform(get(PASSWORD_SETUP).param("token", token))
                .andExpect(status().isOk())
                .andExpect(header().string("Referrer-Policy", "strict-origin"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("autocomplete=\"new-password\"")))
                .andReturn();
        mvc.perform(post(PASSWORD_SETUP).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("token", token).param("password", NEW_PASSWORD)
                .param("confirmation", NEW_PASSWORD)).andExpect(status().isForbidden());
        mvc.perform(post(PASSWORD_SETUP).with(csrf()).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("token", token)
                .param("password", NEW_PASSWORD).param("confirmation", "different-password"))
                .andExpect(status().isBadRequest());
        mvc.perform(post(PASSWORD_SETUP).with(csrf()).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("token", token)
                .param("password", "short").param("confirmation", "short"))
                .andExpect(status().isBadRequest());
        assertThat(setupPage.getResponse().getContentAsString()).doesNotContain(NEW_PASSWORD);

        mvc.perform(post(PASSWORD_SETUP).with(csrf()).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("token", token)
                .param("password", NEW_PASSWORD).param("confirmation", NEW_PASSWORD))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Votre compte coach est activé")));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.coach_password_setup WHERE adherent_id = ?",
                Long.class, id)).isZero();
        String finalHash = jdbc.queryForObject("SELECT password_hash FROM public.adherents WHERE id = ?",
                String.class, id);
        assertThat(encoder.matches(NEW_PASSWORD, finalHash)).isTrue();
        assertThat(finalHash).isNotEqualTo(NEW_PASSWORD);
        mvc.perform(post(PASSWORD_SETUP).with(csrf()).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("token", token)
                .param("password", NEW_PASSWORD).param("confirmation", NEW_PASSWORD))
                .andExpect(status().isBadRequest());

        var session = login(email, NEW_PASSWORD);
        mvc.perform(get("/api/me").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("COACH"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        setBlocked(id, true);
        mvc.perform(get("/api/me").session(session)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").with(csrf()).param("email", email).param("password", NEW_PASSWORD))
                .andExpect(status().isUnauthorized());
        setBlocked(id, false);
        mvc.perform(get("/api/me").session(session)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me").session(login(email, NEW_PASSWORD))).andExpect(status().isOk());

        mvc.perform(put(PATH + "/" + id).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"Nora-Updated\",\"lastName\":\"Martin\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(get(PATH).with(admin).param("search", "Nora-Updated"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.matching").value(1))
                .andExpect(jsonPath("$.coaches[0].displayName").value("Nora-Updated Martin"));
    }

    @Test void smtpFailureRollsBackCoachAndInvitationAndCsrfStaysRequired() throws Exception {
        String email = newEmail();
        var admin = user("admin").roles("ADMIN");
        doThrow(new MailSendException("Test SMTP failure")).when(sender).send(any(MimeMessage.class));
        mvc.perform(post(PATH).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(createBody(email, "Sam", "Lee"))).andExpect(status().isServiceUnavailable());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.adherents WHERE email = ?",
                Long.class, email)).isZero();
        mvc.perform(post(PATH).with(admin).with(csrf().useInvalidToken()).contentType(MediaType.APPLICATION_JSON)
                .content(createBody(email, "Sam", "Lee"))).andExpect(status().isForbidden());
    }

    @Test void coachAdministrationCannotUpdateMemberOrAdminRows() throws Exception {
        String email = newEmail();
        long memberId = jdbc.queryForObject("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, 'Member', ?, 'MEMBER') RETURNING id
                """, Long.class, email, encoder.encode(NEW_PASSWORD));
        String adminEmail = "admin-" + email;
        testEmails.add(adminEmail);
        long adminId = jdbc.queryForObject("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, 'Admin', ?, 'ADMIN') RETURNING id
                """, Long.class, adminEmail, encoder.encode(NEW_PASSWORD));
        var admin = user("admin").roles("ADMIN");
        for (long id : List.of(memberId, adminId)) {
            mvc.perform(put(PATH + "/" + id).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"firstName\":\"Changed\",\"lastName\":\"Role\"}"))
                    .andExpect(status().isNotFound());
            mvc.perform(put(PATH + "/" + id + "/status").with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"blocked\":true}"))
                    .andExpect(status().isNotFound());
        }
        assertThat(jdbc.queryForObject("SELECT role FROM public.adherents WHERE id = ?", String.class, memberId))
                .isEqualTo("MEMBER");
        assertThat(jdbc.queryForObject("SELECT role FROM public.adherents WHERE id = ?", String.class, adminId))
                .isEqualTo("ADMIN");
    }

    private String newEmail() {
        String email = "coach-" + UUID.randomUUID() + "@example.test";
        testEmails.add(email);
        return email;
    }

    private void persistActor(String email, String role) {
        jdbc.update("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, 'Test actor', ?, ?)
                """, email, encoder.encode(NEW_PASSWORD), role);
    }

    private static String createBody(String email, String firstName, String lastName) {
        return "{\"email\":\"" + email + "\",\"firstName\":\"" + firstName + "\",\"lastName\":\"" + lastName + "\"}";
    }

    private MimeMessage receivedMessage(String email) {
        return java.util.Arrays.stream(SMTP.getReceivedMessages())
                .filter(message -> {
                    try { return message.getAllRecipients()[0].toString().equals(email); }
                    catch (Exception error) { throw new IllegalStateException(error); }
                }).findFirst().orElseThrow();
    }

    private static String tokenFrom(String html) {
        Matcher matcher = Pattern.compile("set-coach-password\\?token=([A-Za-z0-9_-]{43})").matcher(html);
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private MockHttpSession login(String email, String password) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf())
                .param("email", email).param("password", password))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    private void setBlocked(long id, boolean blocked) throws Exception {
        mvc.perform(put(PATH + "/" + id + "/status").with(user("admin").roles("ADMIN")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"blocked\":" + blocked + "}"))
                .andExpect(status().isNoContent());
    }
}
