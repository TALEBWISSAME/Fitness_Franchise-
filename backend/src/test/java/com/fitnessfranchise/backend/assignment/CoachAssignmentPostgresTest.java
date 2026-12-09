package com.fitnessfranchise.backend.assignment;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "fitness.auth.enabled=true",
    "fitness.email-confirmation.enabled=false",
    "spring.datasource.url=${W01_TEST_DB_URL}",
    "spring.datasource.username=${W01_TEST_DB_USERNAME}",
    "spring.datasource.password=${W01_TEST_DB_PASSWORD}"})
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named = "RUN_W01_POSTGRES_TESTS", matches = "true")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_URL",
    matches = "jdbc:postgresql://[^/]+/fitness_franchise_w01_test(?:\\?.*)?")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_USERNAME", matches = ".+")
@EnabledIfEnvironmentVariable(named = "W01_TEST_DB_PASSWORD", matches = ".+")
class CoachAssignmentPostgresTest {
    private static final String ADMIN_PATH = "/api/admin/coach-assignments";
    private static final String COACH_PATH = "/api/coach/adherents";
    private final List<String> testEmails = new ArrayList<>();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;

    @AfterEach void cleanUp() {
        for (String email : testEmails) jdbc.update("DELETE FROM public.adherents WHERE email = ?", email);
    }

    @Test void adminAssignmentReplaceRemovalAndRoleScopedReadsArePersistentAndImmediate() throws Exception {
        long member = account("MEMBER", false);
        String memberEmail = emailOf(member);
        long unassignedMember = account("MEMBER", false);
        long coachA = account("COACH", false);
        long coachB = account("COACH", false);
        String coachAEmail = emailOf(coachA);
        String coachBEmail = emailOf(coachB);
        long blockedCoach = account("COACH", true);
        long pendingCoach = account("COACH", false);
        jdbc.update("""
                INSERT INTO public.coach_password_setup (adherent_id, token_hash, expires_at)
                VALUES (?, ?, statement_timestamp() + INTERVAL '1 hour')
                """, pendingCoach, tokenHash());
        String admin = "admin-assignment-" + UUID.randomUUID() + "@example.test";
        String memberActor = testEmail();
        long memberActorId = insertAccount(memberActor, "MEMBER", false);

        mvc.perform(get(ADMIN_PATH)).andExpect(status().isUnauthorized());
        for (String role : List.of("MEMBER", "COACH")) {
            String actorEmail = role.equals("COACH") ? coachAEmail : memberActor;
            mvc.perform(get(ADMIN_PATH).with(user(actorEmail).roles(role))).andExpect(status().isForbidden());
            mvc.perform(put(ADMIN_PATH + "/" + member).with(user(actorEmail).roles(role)).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + coachA + "}"))
                    .andExpect(status().isForbidden());
        }

        var administrator = user(admin).roles("ADMIN");
        mvc.perform(get(ADMIN_PATH).with(administrator).param("search", memberEmail).param("status", "UNASSIGNED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matching").value(1))
                .andExpect(jsonPath("$.members[0].email").value(memberEmail))
                .andExpect(jsonPath("$.members[0].coachId").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.stats.totalMembers").isNumber())
                .andExpect(jsonPath("$.stats.assignedMembers").isNumber())
                .andExpect(jsonPath("$.stats.unassignedMembers").isNumber())
                .andExpect(jsonPath("$.stats.activeCoaches").isNumber())
                .andExpect(jsonPath("$.coaches[?(@.id == " + coachA + ")]").exists())
                .andExpect(jsonPath("$.coaches[?(@.id == " + blockedCoach + ")]").doesNotExist())
                .andExpect(jsonPath("$.coaches[?(@.id == " + pendingCoach + ")]").doesNotExist())
                .andExpect(jsonPath("$.members[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$.members[0].city").doesNotExist())
                .andExpect(jsonPath("$.members[0].sportObjective").doesNotExist());

        mvc.perform(put(ADMIN_PATH + "/" + member).with(administrator)
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + coachA + "}"))
                .andExpect(status().isForbidden());
        mvc.perform(put(ADMIN_PATH + "/" + member).with(administrator).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + coachA + "}"))
                .andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("SELECT coach_id FROM public.coach_assignments WHERE member_id = ?",
                Long.class, member)).isEqualTo(coachA);

        mvc.perform(get(COACH_PATH).with(user(coachAEmail).roles("COACH")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(member))
                .andExpect(jsonPath("$[0].email").value(memberEmail))
                .andExpect(jsonPath("$[1]").doesNotExist())
                .andExpect(jsonPath("$[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$[0].gender").doesNotExist())
                .andExpect(jsonPath("$[0].city").doesNotExist())
                .andExpect(jsonPath("$[0].sportObjective").doesNotExist());
        mvc.perform(get(COACH_PATH + "/" + member).with(user(coachAEmail).roles("COACH")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(member));
        mvc.perform(get(COACH_PATH + "/" + unassignedMember).with(user(coachAEmail).roles("COACH")))
                .andExpect(status().isNotFound());
        mvc.perform(get(COACH_PATH).with(user(memberActor).roles("MEMBER"))).andExpect(status().isForbidden());
        mvc.perform(get(COACH_PATH).with(user(admin).roles("ADMIN"))).andExpect(status().isForbidden());

        mvc.perform(put(ADMIN_PATH + "/" + member).with(administrator).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + coachB + "}"))
                .andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("SELECT coach_id FROM public.coach_assignments WHERE member_id = ?",
                Long.class, member)).isEqualTo(coachB);
        mvc.perform(get(COACH_PATH).with(user(coachAEmail).roles("COACH")))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get(COACH_PATH + "/" + member).with(user(coachAEmail).roles("COACH")))
                .andExpect(status().isNotFound());
        mvc.perform(get(COACH_PATH).with(user(coachBEmail).roles("COACH")))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(member));
        mvc.perform(get(COACH_PATH + "/" + member).with(user(coachBEmail).roles("COACH")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(member));

        mvc.perform(delete(ADMIN_PATH + "/" + member).with(administrator))
                .andExpect(status().isForbidden());
        mvc.perform(delete(ADMIN_PATH + "/" + member).with(administrator).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(get(COACH_PATH).with(user(coachBEmail).roles("COACH")))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get(COACH_PATH + "/" + member).with(user(coachBEmail).roles("COACH")))
                .andExpect(status().isNotFound());
        mvc.perform(delete(ADMIN_PATH + "/" + member).with(administrator).with(csrf()))
                .andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.coach_assignments WHERE member_id = ?",
                Long.class, member)).isZero();
        assertThat(memberActorId).isPositive();
    }

    @Test void blockedAccountsWrongRolesAndUnknownFieldsCannotBeAssigned() throws Exception {
        long member = account("MEMBER", false);
        long blockedMember = account("MEMBER", true);
        long coach = account("COACH", false);
        long otherCoach = account("COACH", false);
        long blockedCoach = account("COACH", true);
        long administratorId = account("ADMIN", false);
        long pendingCoach = account("COACH", false);
        jdbc.update("""
                INSERT INTO public.coach_password_setup (adherent_id, token_hash, expires_at)
                VALUES (?, ?, statement_timestamp() + INTERVAL '1 hour')
                """, pendingCoach, tokenHash());
        var admin = user("admin").roles("ADMIN");

        for (long targetMember : List.of(member, blockedMember, coach, administratorId)) {
            long expectedCoach = targetMember == member ? blockedCoach
                    : targetMember == coach ? otherCoach : coach;
            mvc.perform(put(ADMIN_PATH + "/" + targetMember).with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + expectedCoach + "}"))
                    .andExpect(status().isConflict());
        }
        mvc.perform(put(ADMIN_PATH + "/" + member).with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + pendingCoach + "}"))
                .andExpect(status().isConflict());
        mvc.perform(put(ADMIN_PATH + "/" + member).with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + coach + ",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put(ADMIN_PATH + "/" + member).with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":999999999999}"))
                .andExpect(status().isNotFound());
        mvc.perform(put(ADMIN_PATH + "/" + member).with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + member + "}"))
                .andExpect(status().isBadRequest());

        mvc.perform(put(ADMIN_PATH + "/" + member).with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"coachId\":" + coach + "}"))
                .andExpect(status().isNoContent());
        mvc.perform(get(COACH_PATH).with(user(emailOf(coach)).roles("COACH")))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(member));
        jdbc.update("UPDATE public.adherents SET blocked = TRUE WHERE id = ?", member);
        mvc.perform(get(COACH_PATH).with(user(emailOf(coach)).roles("COACH")))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get(COACH_PATH + "/" + member).with(user(emailOf(coach)).roles("COACH")))
                .andExpect(status().isNotFound());
        mvc.perform(get(COACH_PATH).with(user(emailOf(blockedCoach)).roles("COACH")))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(COACH_PATH).with(user(emailOf(pendingCoach)).roles("COACH")))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(COACH_PATH).with(user("anonymous").roles("UNKNOWN")))
                .andExpect(status().isForbidden());
    }

    private long account(String role, boolean blocked) {
        return insertAccount(testEmail(), role, blocked);
    }

    private long insertAccount(String email, String role, boolean blocked) {
        testEmails.add(email);
        return jdbc.queryForObject("""
                INSERT INTO public.adherents (email, display_name, password_hash, role, first_name, last_name, blocked)
                VALUES (?, 'Assignment Test', ?, ?, 'Assignment', 'Test', ?)
                RETURNING id
                """, Long.class, email, encoder.encode("assignment-example-password"), role, blocked);
    }

    private String emailOf(long id) {
        return jdbc.queryForObject("SELECT email FROM public.adherents WHERE id = ?", String.class, id);
    }

    private String testEmail() {
        return "assignment-" + UUID.randomUUID() + "@example.test";
    }

    private static String tokenHash() {
        return UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
    }
}
