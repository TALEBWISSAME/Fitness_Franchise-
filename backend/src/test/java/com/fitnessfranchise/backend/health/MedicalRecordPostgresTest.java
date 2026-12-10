package com.fitnessfranchise.backend.health;

import com.fitnessfranchise.backend.auth.AccountStore;
import static com.fitnessfranchise.backend.health.MedicalRecordController.*;
import java.math.BigDecimal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockHttpSession;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.web.server.ResponseStatusException;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

// Dedicated disposable database only: do not point this at an existing application database.
@EnabledIfEnvironmentVariable(named="HEALTH_TEST_DB_URL", matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={
    "spring.datasource.url=${HEALTH_TEST_DB_URL}", "spring.datasource.username=postgres", "spring.datasource.password=",
    "spring.jpa.show-sql=false"})
@AutoConfigureMockMvc
class MedicalRecordPostgresTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate database;

    @Test void realSessionsPersistAndRejectCrossAccountHttpRequests() throws Exception {
        try {
            var a = registerAndLogin("session-a@example.test");
            var b = registerAndLogin("session-b@example.test");
            mvc.perform(put("/api/me/health")
                .session(a).with(csrf())
                .contentType("application/json").content("{\"heightCm\":172,\"weightKg\":66}"))
                .andExpect(status().isOk());
            var added = mvc.perform(post("/api/me/health/items")
                .session(a).with(csrf())
                .contentType("application/json").content("{\"category\":\"ALLERGY\",\"description\":\"Exemple fictif\"}"))
                .andExpect(status().isCreated()).andReturn();
            long id = new com.fasterxml.jackson.databind.ObjectMapper().readTree(added.getResponse().getContentAsString()).get("id").asLong();
            mvc.perform(get("/api/me/health").session(a))
                .andExpect(jsonPath("$.heightCm").value(172))
                .andExpect(jsonPath("$.items[0].description").value("Exemple fictif"));
            mvc.perform(get("/api/me/health?adherentId=1").session(b))
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.heightCm").isEmpty());
            mvc.perform(put("/api/me/health/items/"+id)
                .session(b).with(csrf())
                .contentType("application/json").content("{\"category\":\"ALLERGY\",\"description\":\"Tentative fictive\"}"))
                .andExpect(status().isNotFound());
            mvc.perform(delete("/api/me/health/items/"+id)
                .session(b).with(csrf()))
                .andExpect(status().isNotFound());
            mvc.perform(get("/api/me/health").session(a))
                .andExpect(jsonPath("$.items[0].description").value("Exemple fictif"));
        } finally {
            database.update("DELETE FROM adherents WHERE email IN ('session-a@example.test','session-b@example.test')");
        }
    }
    private MockHttpSession registerAndLogin(String email) throws Exception {
        mvc.perform(post("/api/auth/register")
            .with(csrf())
            .contentType("application/json").content("{\"email\":\""+email+"\",\"displayName\":\"Compte fictif\",\"password\":\"Fictif-test-2026!\"}"))
            .andExpect(status().isCreated());
        return (MockHttpSession) mvc.perform(
            post("/api/auth/login")
            .with(csrf())
            .param("email", email).param("password", "Fictif-test-2026!"))
            .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }
    @Test void committedDataSurvivesNewServiceAndForeignOwnerCannotReadOrMutate() {
        var jdbc = new JdbcTemplate(new DriverManagerDataSource(System.getenv("HEALTH_TEST_DB_URL"), "postgres", ""));
        Long a = jdbc.queryForObject("INSERT INTO adherents(display_name,email,password_hash) VALUES ('Fictif A','health-a@example.test','unused') RETURNING id", Long.class);
        Long b = jdbc.queryForObject("INSERT INTO adherents(display_name,email,password_hash) VALUES ('Fictif B','health-b@example.test','unused') RETURNING id", Long.class);
        var accounts = mock(AccountStore.class);
        when(accounts.findByEmail("a")).thenReturn(Optional.of(new AccountStore.Account(a,"health-a@example.test","Fictif A","unused")));
        when(accounts.findByEmail("b")).thenReturn(Optional.of(new AccountStore.Account(b,"health-b@example.test","Fictif B","unused")));
        var service = new MedicalRecordService(accounts, jdbc);
        try {
            service.update("a", new Measurements(new BigDecimal("170"), new BigDecimal("65")));
            var injury = service.add("a", new ItemRequest(Category.INJURY, "Blessure fictive A"));
            var second = service.add("a", new ItemRequest(Category.INJURY, "Blessure fictive B"));
            service.add("a", new ItemRequest(Category.ALLERGY, "Allergie fictive"));
            service.add("a", new ItemRequest(Category.LIMITATION, "Limitation fictive"));
            var fresh = new MedicalRecordService(accounts, new JdbcTemplate(new DriverManagerDataSource(System.getenv("HEALTH_TEST_DB_URL"), "postgres", "")));
            assertThat(fresh.get("a").heightCm()).isEqualByComparingTo("170");
            assertThat(fresh.get("a").weightKg()).isEqualByComparingTo("65");
            assertThat(fresh.get("a").items()).hasSize(4);
            assertThat(fresh.get("b").items()).isEmpty();
            assertThat(fresh.get("b").heightCm()).isNull();
            assertThatThrownBy(() -> fresh.edit("b", injury.id(), new ItemRequest(Category.ALLERGY,"Tentative fictive")))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode().value()).isEqualTo(404));
            assertThatThrownBy(() -> fresh.delete("b", injury.id())).isInstanceOf(ResponseStatusException.class);
            fresh.update("b", new Measurements(new BigDecimal("180"), null));
            assertThat(fresh.get("a").heightCm()).isEqualByComparingTo("170");
            fresh.edit("a", injury.id(), new ItemRequest(Category.INJURY,"Blessure fictive modifiée"));
            fresh.delete("a", second.id());
            assertThat(service.get("a").items()).hasSize(3).anyMatch(i -> i.description().equals("Blessure fictive modifiée"));
            fresh.update("a", new Measurements(null, null));
            assertThat(service.get("a").heightCm()).isNull();
        } finally {
            jdbc.update("DELETE FROM adherents WHERE id IN (?,?)", a,b);
        }
    }
}
