package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.activity.ActivityRequest;
import com.fitnessfranchise.backend.activity.PostgresOwnedActivityStore;
import com.fitnessfranchise.backend.equipment.EquipmentStatus;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDateTime;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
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
class AdminEquipmentPostgresTest {
    private static final String PATH = "/api/admin/equipments";
    private final List<Long> equipmentIds = new ArrayList<>();
    private final List<String> testEmails = new ArrayList<>();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    @Autowired PostgresOwnedActivityStore activities;
    @Autowired ObjectMapper mapper;

    @AfterEach
    void cleanUp() {
        for (Long id : equipmentIds) {
            jdbc.update("DELETE FROM public.activities WHERE equipment_id = ?", id);
            jdbc.update("DELETE FROM public.equipments WHERE id = ?", id);
        }
        for (String email : testEmails) jdbc.update("DELETE FROM public.adherents WHERE email = ?", email);
    }

    @Test
    void adminCanCreateEditDisableAndReactivateWithoutLosingActivityHistory() throws Exception {
        String memberEmail = "equipment-member-" + UUID.randomUUID() + "@example.test";
        testEmails.add(memberEmail);
        long memberId = jdbc.queryForObject("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, 'Equipment Test Member', ?, 'MEMBER') RETURNING id
                """, Long.class, memberEmail, encoder.encode("equipment-test-password"));

        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(get(PATH).with(user(memberEmail).roles("MEMBER"))).andExpect(status().isForbidden());
        var admin = user("equipment-admin").roles("ADMIN");
        mvc.perform(get(PATH).with(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.total").isNumber())
                .andExpect(jsonPath("$.stats.available").isNumber())
                .andExpect(jsonPath("$.stats.maintenance").isNumber())
                .andExpect(jsonPath("$.stats.disabled").isNumber());

        String createBody = """
                {"name":"Tapis de test","type":"treadmill","category":"Cardio","status":"AVAILABLE"}
                """;
        MvcResult created = mvc.perform(post(PATH).with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Tapis de test"))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.type").value("TREADMILL"))
                .andExpect(jsonPath("$.category").value("cardio"))
                .andExpect(jsonPath("$.status").value("AVAILABLE"))
                .andReturn();
        long equipmentId = mapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();
        equipmentIds.add(equipmentId);

        ActivityRequest activity = new ActivityRequest(equipmentId, null, 25, 3.2,
                LocalDateTime.parse("2026-12-01T10:00:00"));
        activities.save(activity, memberId);

        mvc.perform(put(PATH + "/" + equipmentId).with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"name":"Tapis modifié","type":"TREADMILL","category":"cardio","status":"AVAILABLE"}
                        """))
                .andExpect(status().isNoContent());
        mvc.perform(get(PATH).with(admin).param("search", "Tapis modifié").param("status", "AVAILABLE"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.matching").value(1))
                .andExpect(jsonPath("$.machines[0].name").value("Tapis modifié"));

        mvc.perform(put(PATH + "/" + equipmentId + "/status").with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"DISABLED\"}"))
                .andExpect(status().isNoContent());
        assertThatThrownBy(() -> activities.save(activity, memberId))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode().value()).isEqualTo(409));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.activities WHERE equipment_id = ?",
                Long.class, equipmentId)).isEqualTo(1);
        mvc.perform(get("/api/equipments").with(user(memberEmail).roles("MEMBER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + equipmentId + ")].status").value("DISABLED"));

        mvc.perform(put(PATH + "/" + equipmentId + "/status").with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"AVAILABLE\"}"))
                .andExpect(status().isNoContent());
        activities.save(activity, memberId);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM public.activities WHERE equipment_id = ?",
                Long.class, equipmentId)).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT status FROM public.equipments WHERE id = ?",
                String.class, equipmentId)).isEqualTo(EquipmentStatus.AVAILABLE.name());
    }

    @Test
    void adminWritesRequireCsrfAndCoachesCannotManageEquipment() throws Exception {
        String coachEmail = "equipment-coach-" + UUID.randomUUID() + "@example.test";
        testEmails.add(coachEmail);
        jdbc.update("""
                INSERT INTO public.adherents (email, display_name, password_hash, role)
                VALUES (?, 'Equipment Test Coach', ?, 'COACH')
                """, coachEmail, encoder.encode("equipment-test-password"));
        String body = """
                {"name":"Machine test","type":"LEG_PRESS","category":"lower-body","status":"AVAILABLE"}
                """;
        var admin = user("equipment-admin").roles("ADMIN");
        mvc.perform(post(PATH).with(admin).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(post(PATH).with(user(coachEmail).roles("COACH")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
    }
}
