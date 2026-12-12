package com.fitnessfranchise.backend.auth;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Real PostgreSQL tests using Lamia's schema and the JPA adapters.
 * SQL fixtures exercise persisted role strings without using the entity constructor.
 * No schema generation, test account mock or automatic migrations here.
 * Transactions roll back rows except the explicit commit test, which cleans up its own email.
 * PostgreSQL identity sequences may advance.
 */
@SpringBootTest(properties = {
    "fitness.auth.enabled=true",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.datasource.url=${W01_TEST_DB_URL}",
    "spring.datasource.username=${W01_TEST_DB_USERNAME}",
    "spring.datasource.password=${W01_TEST_DB_PASSWORD}"})
@AutoConfigureMockMvc
@Transactional
@EnabledIfEnvironmentVariable(named = "RUN_W01_POSTGRES_TESTS", matches = "true")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_URL",
    matches = "jdbc:postgresql://[^/]+/fitness_franchise_w01_test(?:\\?.*)?")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_USERNAME", matches = ".+")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_PASSWORD", matches = ".+")
class AccountPostgresIntegrationTest {
    @Test void personalQueryExcludesOtherOwnerAndLegacyAndHonorsInclusiveDates() throws Exception {
        var owner = adherents.saveAndFlush(new Adherent("read-a-" + UUID.randomUUID() + "@example.test", "A", "hash"));
        var other = adherents.saveAndFlush(new Adherent("read-b-" + UUID.randomUUID() + "@example.test", "B", "hash"));
        var request = new com.fitnessfranchise.backend.activity.ActivityRequest("BIKE", 20, 2.5,
                java.time.LocalDateTime.parse("2026-10-11T23:59:59"));
        var own = activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(request, owner));
        var otherActivity = activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(request, other));
        activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(request));
        activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(
                new com.fitnessfranchise.backend.activity.ActivityRequest("BIKE", 20, 2.5,
                        java.time.LocalDateTime.parse("2026-10-12T00:00:00")), owner));
        assertThat(activities.findMyActivitiesFiltered(owner.getId(),
                java.time.LocalDateTime.parse("2026-10-11T00:00:00"),
                java.time.LocalDateTime.parse("2026-10-12T00:00:00"), "BIKE"))
                .extracting(com.fitnessfranchise.backend.activity.Activity::getId).containsExactly(own.getId());
        assertThat(activities.findMyActivitiesFiltered(owner.getId(), null, null, "TREADMILL")).isEmpty();

        var memberSession = user(owner.getEmail()).roles("MEMBER");
        mvc.perform(get("/api/activities").with(memberSession)
                .param("memberId", other.getId().toString()).param("from", "2026-10-11").param("to", "2026-10-11"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(own.getId()))
                .andExpect(jsonPath("$[0].adherent").doesNotExist());
        mvc.perform(get("/api/activities").with(user(other.getEmail()).roles("MEMBER"))
                .param("adherentId", owner.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(otherActivity.getId()));
        mvc.perform(get("/api/me/activity-summary").with(memberSession)
                .param("memberId", other.getId().toString()).param("from", "2026-10-12").param("to", "2026-10-12"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalSessions").value(1));
    }
    @Test void weeklyGoalsPersistUpdateAndStayIsolated() throws Exception {
        String email = "goal-" + UUID.randomUUID() + "@example.test";
        var owner = store.create(email, "Goal", encoder.encode("example-password"));
        var monday = java.time.LocalDate.now(java.time.ZoneId.of("Europe/Paris"))
                .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        jdbc.update("INSERT INTO public.weekly_goals (adherent_id, week_start, target_sessions) VALUES (?, ?, ?)",
                owner.id(), monday.minusWeeks(1), 7);
        var request = new com.fitnessfranchise.backend.activity.ActivityRequest("TREADMILL", 20, 2.5, monday.atStartOfDay());
        var ownerEntity = adherents.findById(owner.id()).orElseThrow();
        activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(request, ownerEntity));
        activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(request));
        activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(
                new com.fitnessfranchise.backend.activity.ActivityRequest("TREADMILL", 20, 2.5, monday.plusWeeks(1).atStartOfDay()), ownerEntity));
        var memberSession = user(email).roles("MEMBER");
        mvc.perform(get("/api/me/weekly-goal").with(memberSession))
                .andExpect(status().isOk()).andExpect(jsonPath("$.targetSessions").isEmpty())
                .andExpect(jsonPath("$.completedSessions").value(1));
        for (int target : new int[] {3, 1}) {
            mvc.perform(put("/api/me/weekly-goal").with(memberSession).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"targetSessions\":" + target + "}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.targetSessions").value(target));
        }
        mvc.perform(get("/api/me/weekly-goal").with(memberSession)).andExpect(status().isOk())
                .andExpect(jsonPath("$.achieved").value(true)).andExpect(jsonPath("$.progressPercent").value(100));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.weekly_goals WHERE adherent_id = ?", Long.class, owner.id())).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT target_sessions FROM public.weekly_goals WHERE adherent_id = ? AND week_start = ?",
                Integer.class, owner.id(), monday.minusWeeks(1))).isEqualTo(7);
        var other = store.create("goal-b-" + UUID.randomUUID() + "@example.test", "Other", encoder.encode("example-password"));
        mvc.perform(get("/api/me/weekly-goal").with(user(other.email()).roles("MEMBER")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.targetSessions").isEmpty())
                .andExpect(jsonPath("$.completedSessions").value(0));
    }
    @Autowired MockMvc mvc;
    @Autowired AccountStore store;
    @Autowired AdherentRepository adherents;
    @Autowired com.fitnessfranchise.backend.activity.ActivityRepository activities;
    @Autowired EntityManager entityManager;
    @Autowired JdbcTemplate jdbc;
    @Autowired org.springframework.security.crypto.password.PasswordEncoder encoder;

    @Test void adminListsAndUpdatesMemberIdentityWithoutExposingSecretsOrChangingRole() throws Exception {
        String email = "managed-" + UUID.randomUUID() + "@example.test";
        long id = store.create(email, "Compte historique", encoder.encode("example-password")).id();
        String coachEmail = "managed-coach-" + UUID.randomUUID() + "@example.test";
        jdbc.update("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, 'Coach historique', ?, 'COACH')
                """, coachEmail, encoder.encode("example-password"));
        var admin = user("admin").roles("ADMIN");
        String base = "/api/admin/members";
        mvc.perform(get(base).param("search", email)).andExpect(status().isUnauthorized());
        for (String role : java.util.List.of("MEMBER", "COACH")) {
            String actor = role.equals("COACH") ? coachEmail : email;
            mvc.perform(get(base).with(user(actor).roles(role))).andExpect(status().isForbidden());
            mvc.perform(put(base + "/" + id + "/status").with(user(actor).roles(role)).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"blocked\":true}"))
                    .andExpect(status().isForbidden());
        }
        mvc.perform(put(base + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"Nom modifié\"}")).andExpect(status().isForbidden());
        mvc.perform(put(base + "/" + id).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"Nom modifié\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());
        for (String role : java.util.List.of("COACH", "ADMIN")) {
            long staffId = jdbc.queryForObject("""
                    INSERT INTO public.adherents (email, display_name, password_hash, role)
                    VALUES (?, 'Staff', 'test-hash', ?) RETURNING id
                    """, Long.class, role.toLowerCase(java.util.Locale.ROOT) + "-" + email, role);
            mvc.perform(put(base + "/" + staffId).with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"displayName\":\"Nom modifié\"}"))
                    .andExpect(status().isNotFound());
            mvc.perform(put(base + "/" + staffId + "/status").with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"blocked\":true}"))
                    .andExpect(status().isNotFound());
            assertThat(jdbc.queryForObject("SELECT display_name FROM public.adherents WHERE id = ?", String.class, staffId))
                    .isEqualTo("Staff");
            assertThat(jdbc.queryForObject("SELECT blocked FROM public.adherents WHERE id = ?", Boolean.class, staffId))
                    .isFalse();
        }
        mvc.perform(put(base + "/" + id).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"Camille\",\"lastName\":\"Martin\",\"displayName\":\"Camille Martin\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(get(base).with(admin).param("search", email).param("status", "ACTIVE")
                .param("verification", "UNVERIFIED"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.matching").value(1))
                .andExpect(jsonPath("$.members[0].firstName").value("Camille"))
                .andExpect(jsonPath("$.members[0].lastName").value("Martin"))
                .andExpect(jsonPath("$.members[0].email").value(email))
                .andExpect(jsonPath("$.members[0].blocked").value(false))
                .andExpect(jsonPath("$.members[0].emailVerified").value(false))
                .andExpect(jsonPath("$.members[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$.members[0].tokenHash").doesNotExist())
                .andExpect(jsonPath("$.members[0].city").doesNotExist())
                .andExpect(jsonPath("$.stats.active").isNumber())
                .andExpect(jsonPath("$.stats.blocked").isNumber())
                .andExpect(jsonPath("$.stats.total").isNumber())
                .andExpect(jsonPath("$.stats.recent").isNumber());
        mvc.perform(get(base).with(admin).param("search", email).param("status", "BLOCKED"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.matching").value(0));
        assertThat(jdbc.queryForObject("SELECT role FROM public.adherents WHERE id = ?", String.class, id))
                .isEqualTo("MEMBER");
    }

    @Test void blockingRevokesExistingSessionsAndUnblockingRequiresFreshAuthentication() throws Exception {
        String email = "blocked-" + UUID.randomUUID() + "@example.test";
        long id = store.create(email, "Compte test", encoder.encode("example-password")).id();
        var activeSession = memberSession(email);
        var unusedSession = memberSession(email);
        mvc.perform(get("/api/me").session(activeSession)).andExpect(status().isOk());
        setBlocked(id, true);
        mvc.perform(get("/api/me").session(activeSession)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").with(csrf())
                .param("email", email).param("password", "example-password"))
                .andExpect(status().isUnauthorized());
        setBlocked(id, false);
        mvc.perform(get("/api/activities").session(unusedSession)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me").session(memberSession(email))).andExpect(status().isOk());
    }

    private MockHttpSession memberSession(String email) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf())
                .param("email", email).param("password", "example-password"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    private void setBlocked(long id, boolean blocked) throws Exception {
        mvc.perform(put("/api/admin/members/" + id + "/status").with(user("admin").roles("ADMIN")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"blocked\":" + blocked + "}"))
                .andExpect(status().isNoContent());
    }

    @Test void adminDistributionIncludesCategorizedAndLegacyActivities() throws Exception {
        Long equipmentId = jdbc.queryForObject("""
                INSERT INTO public.equipments (name, type, category)
                VALUES ('Machine test', 'ROWING', 'Catégorie PostgreSQL de test') RETURNING id
                """, Long.class);
        jdbc.update("""
                INSERT INTO public.activities (equipment_type, equipment_id, duration_minutes, distance_km, date)
                VALUES ('ROWING', ?, 10, 2.5, CURRENT_TIMESTAMP), ('ROWING', NULL, 10, 2.5, CURRENT_TIMESTAMP)
                """, equipmentId);
        var counts = activities.countByEquipmentCategory();
        assertThat(counts).anySatisfy(row -> {
            assertThat(row.getCategory()).isEqualTo("Catégorie PostgreSQL de test");
            assertThat(row.getCount()).isEqualTo(1);
        });
        assertThat(counts).anySatisfy(row -> {
            assertThat(row.getCategory()).isEqualTo("Non classées");
            assertThat(row.getCount()).isPositive();
        });
        assertThat(counts.stream().mapToLong(row -> row.getCount()).sum()).isEqualTo(activities.count());
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"COACH", "ADMIN"})
    void persistedStaffAccountCanLoginWithStoredRole(Role role) throws Exception {
        String email = "role-" + UUID.randomUUID() + "@example.test";
        String hash = encoder.encode("example-password");
        jdbc.update("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, ?, ?, ?)
                """, email, "Compte " + role.name(), hash, role.name());
        entityManager.clear();

        var account = store.findByEmail(email).orElseThrow();
        assertThat(account.role()).isEqualTo(role);
        assertThat(adherents.findById(account.id()).orElseThrow().getRole()).isEqualTo(role);
        assertLoginRoleAndProfile(email, role);
        assertThat(jdbc.queryForObject("SELECT role FROM public.adherents WHERE email = ?",
                String.class, email)).isEqualTo(role.name());
    }

    @Test void legacyMemberStringCanBeReadAndAuthenticateWithoutRewritingAccount() throws Exception {
        String email = "legacy-member-" + UUID.randomUUID() + "@example.test";
        String hash = encoder.encode("example-password");
        // Simulate a row written before Role became an enum, independently of current JPA creation.
        jdbc.update("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, ?, ?, 'MEMBER')
                """, email, "Ancien membre", hash);
        var originalRow = jdbc.queryForMap("SELECT * FROM public.adherents WHERE email = ?", email);
        entityManager.clear();

        var account = store.findByEmail(email).orElseThrow();
        assertThat(account.role()).isEqualTo(Role.MEMBER);
        assertThat(account.displayName()).isEqualTo("Ancien membre");
        assertThat(account.passwordHash()).isEqualTo(hash);
        assertThat(adherents.findById(account.id()).orElseThrow().getRole()).isEqualTo(Role.MEMBER);
        assertLoginRoleAndProfile(email, Role.MEMBER);

        entityManager.flush();
        entityManager.clear();
        assertThat(jdbc.queryForMap("SELECT * FROM public.adherents WHERE email = ?", email))
                .isEqualTo(originalRow);
    }

    private void assertLoginRoleAndProfile(String email, Role role) throws Exception {
        var result = mvc.perform(post("/api/auth/login").with(csrf())
                .param("email", email).param("password", "example-password"))
                .andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(session).isNotNull();
        var context = (SecurityContext) session.getAttribute("SPRING_SECURITY_CONTEXT");
        assertThat(context).isNotNull();
        assertThat(context.getAuthentication().getAuthorities()).extracting("authority")
                .containsExactly("ROLE_" + role.name());
        mvc.perform(get("/api/me").session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value(role.name()))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/api/activities").session(session))
                .andExpect(status().is(role == Role.MEMBER ? 200 : 403));
        mvc.perform(get("/api/admin/stats/members/count").session(session))
                .andExpect(status().is(role == Role.ADMIN ? 200 : 403));
    }

    @Test void registrationIsPersistedAndCanAuthenticate() throws Exception {
        assertThat(jdbc.execute((java.sql.Connection connection) ->
                connection.getMetaData().getDatabaseProductName())).isEqualTo("PostgreSQL");
        var email = "w01-" + UUID.randomUUID() + "@example.test";
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"example-password\",\"displayName\":\"Compte test\"}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.passwordHash").doesNotExist());
        entityManager.flush();
        entityManager.clear();
        var saved = store.findByEmail(email).orElseThrow();
        assertThat(saved.id()).isNotNull();
        assertThat(saved.displayName()).isEqualTo("Compte test");
        var row = adherents.findById(saved.id()).orElseThrow();
        assertThat(row.getDisplayName()).isEqualTo("Compte test");
        assertThat(row.getRole()).isEqualTo(Role.MEMBER);
        assertThat(encoder.matches("example-password", saved.passwordHash())).isTrue();
        var result = mvc.perform(post("/api/auth/login").with(csrf())
                .param("email", email).param("password", "example-password"))
            .andExpect(status().isOk()).andReturn();
        mvc.perform(get("/api/me").session((org.springframework.mock.web.MockHttpSession)
                result.getRequest().getSession(false)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.email").value(email));
    }

    @Test void browserResetFormPersistsTheNewPasswordAndAllowsLogin() throws Exception {
        String email = "password-reset-" + UUID.randomUUID() + "@example.test";
        String originalPassword = "original-account-password";
        String newPassword = "new-account-password-2026";
        var account = store.create(email, "Password Reset Test",
                encoder.encode(originalPassword));
        String token = "R".repeat(43);
        String tokenHash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.US_ASCII)));
        jdbc.update("""
                INSERT INTO public.password_reset_tokens (adherent_id, token_hash, expires_at)
                VALUES (?, ?, statement_timestamp() + INTERVAL '1 hour')
                """, account.id(), tokenHash);

        var form = mvc.perform(get("/api/auth/password-reset")
                        .header("Host", "localhost:8080")
                        .param("token", token))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<form method=\"post\" action=\"/api/auth/password-reset\">")))
                .andReturn();
        Matcher csrfField = Pattern.compile("name=\"_csrf\" value=\"([^\"]+)\"")
                .matcher(form.getResponse().getContentAsString());
        assertThat(csrfField.find()).isTrue();
        MockHttpSession session = (MockHttpSession) form.getRequest().getSession(false);
        assertThat(session).isNotNull();

        mvc.perform(post("/api/auth/password-reset")
                        .session(session)
                        .header("Origin", "http://127.0.0.1:8080")
                        .header("Host", "localhost:8080")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", token)
                        .param("password", newPassword)
                        .param("confirmation", newPassword)
                        .param("_csrf", csrfField.group(1)))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://127.0.0.1:8080"))
                .andExpect(header().string("Location",
                        "http://localhost:5173/login?password-reset=success"));

        entityManager.clear();
        String savedHash = jdbc.queryForObject(
                "SELECT password_hash FROM public.adherents WHERE id = ?",
                String.class, account.id());
        assertThat(encoder.matches(newPassword, savedHash)).isTrue();
        assertThat(encoder.matches(originalPassword, savedHash)).isFalse();
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM public.password_reset_tokens WHERE adherent_id = ?
                """, Long.class, account.id())).isZero();

        mvc.perform(post("/api/auth/login").with(csrf())
                        .param("email", email).param("password", originalPassword))
                .andExpect(status().isUnauthorized());
        var login = mvc.perform(post("/api/auth/login").with(csrf())
                        .param("email", email).param("password", newPassword))
                .andExpect(status().isOk()).andReturn();
        mvc.perform(get("/api/me").session((MockHttpSession)
                        login.getRequest().getSession(false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
    }
    @Test void storeEnforcesUniqueEmailWithoutServicePrecheck() {
        var email = "w01-" + UUID.randomUUID() + "@example.test";
        var hash = encoder.encode("example-password");
        store.create(email, "Compte test", hash);
        entityManager.flush();
        assertThatThrownBy(() -> {
            store.create(email, "Autre compte", hash);
            entityManager.flush();
        }).isInstanceOf(AccountStore.DuplicateEmailException.class);
    }
    @Test void newActivitiesBelongToSessionAccountAndLegacyStaysUnassigned() throws Exception {
        var request = new com.fitnessfranchise.backend.activity.ActivityRequest("TREADMILL", 20, 2.5,
                java.time.LocalDateTime.parse("2026-10-11T14:30:00"));
        var legacy = activities.saveAndFlush(new com.fitnessfranchise.backend.activity.Activity(request));
        Long legacyId = legacy.getId();
        for (String name : new String[] {"A", "B"}) {
            var email = "w02-" + UUID.randomUUID() + "@example.test";
            var account = store.create(email, name, encoder.encode("example-password"));
            var login = mvc.perform(post("/api/auth/login").with(csrf())
                .param("email", email).param("password", "example-password"))
                .andExpect(status().isOk()).andReturn();
            mvc.perform(post("/api/activities").with(csrf())
                .session((org.springframework.mock.web.MockHttpSession) login.getRequest().getSession(false))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"equipmentType\":\"TREADMILL\",\"durationMinutes\":20,\"distanceKm\":2.5,\"date\":\"2026-10-11T14:30:00\",\"memberId\":" + legacyId + "}"))
                .andExpect(status().isAccepted());
            entityManager.flush();
            entityManager.clear();
            Long count = jdbc.queryForObject("select count(*) from public.activities where adherent_id = ?", Long.class, account.id());
            assertThat(count).isEqualTo(1L);
        }
        assertThat(activities.findById(legacyId).orElseThrow().getAdherent()).isNull();
        assertThat(jdbc.queryForObject("select adherent_id from public.activities where id = ?", Long.class, legacyId)).isNull();
    }

    @Test
    void postgresRejectsUnsupportedRole() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, 'Invalid role', 'hash', 'UNKNOWN')
                """, "invalid-role-" + UUID.randomUUID() + "@example.test"))
            .hasRootCauseInstanceOf(org.postgresql.util.PSQLException.class)
            .hasStackTraceContaining("adherents_role_allowed");
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"ADMIN", "COACH"})
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    void committedRegistrationIsVisibleToSeparateLoginAndDuplicateIs409(Role requestedRole) throws Exception {
        var email = "w01-commit-" + UUID.randomUUID() + "@example.test";
        try {
            var body = """
                {"email":"%s","password":"example-password","displayName":"Wissame","role":"%s"}
                """.formatted(email, requestedRole.name());
            mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.displayName").value("Wissame"));
            assertThat(jdbc.queryForObject("select role from public.adherents where email = ?", String.class, email)).isEqualTo("MEMBER");
            assertThat(jdbc.queryForObject("select display_name from public.adherents where email = ?", String.class, email)).isEqualTo("Wissame");
            mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
            mvc.perform(post("/api/auth/login").with(csrf()).param("email", email).param("password", "example-password"))
                .andExpect(status().isOk());
        } finally {
            jdbc.update("delete from public.adherents where email = ?", email);
        }
    }

}
