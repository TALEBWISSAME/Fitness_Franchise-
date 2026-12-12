package com.fitnessfranchise.backend.history;
import java.time.*;
import java.util.UUID;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@EnabledIfEnvironmentVariable(named="NUTRITION_TEST_DB_URL",matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={"spring.datasource.url=${NUTRITION_TEST_DB_URL}","spring.datasource.username=postgres","spring.datasource.password=","spring.jpa.show-sql=false"})
@AutoConfigureMockMvc @Transactional
class MemberHistoryPostgresTest {
 @Autowired JdbcTemplate db; @Autowired MockMvc mvc;
 String email;long owner;
 @BeforeEach void setup(){email="history-"+UUID.randomUUID()+"@example.test";owner=create(email,"MEMBER");}
 long create(String email,String role){return db.queryForObject("INSERT INTO adherents(email,display_name,password_hash,role) VALUES (?,'Historique fictif','unused',?) RETURNING id",Long.class,email,role);}
 @Test void capturesRealChangesAndNoOpsAndRollback() {
  db.update("INSERT INTO health_records(adherent_id,height_cm,weight_kg) VALUES (?,170,65)",owner);
  db.update("UPDATE health_records SET weight_kg=65 WHERE adherent_id=?",owner);
  db.update("UPDATE health_records SET weight_kg=66 WHERE adherent_id=?",owner);
  long item=db.queryForObject("INSERT INTO health_items(adherent_id,category,description) VALUES (?,'ALLERGY','Allergie fictive') RETURNING id",Long.class,owner);
  db.update("UPDATE health_items SET description='Correction fictive' WHERE id=?",item);
  db.update("DELETE FROM health_items WHERE id=?",item);
  assertThat(db.queryForObject("SELECT count(*) FROM health_history WHERE adherent_id=?",Integer.class,owner)).isEqualTo(5);
  assertThat(db.queryForObject("SELECT before_data->>'description' FROM health_history WHERE adherent_id=? AND action='DELETE'",String.class,owner)).isEqualTo("Correction fictive");
  db.execute("SAVEPOINT history_check");
  db.update("UPDATE health_records SET weight_kg=67 WHERE adherent_id=?",owner);
  db.execute("ROLLBACK TO SAVEPOINT history_check");
  assertThat(db.queryForObject("SELECT count(*) FROM health_history WHERE adherent_id=?",Integer.class,owner)).isEqualTo(5);
 }
 @Test void thirtyParisCalendarDaysAndOwnerPrivacy() throws Exception {
  LocalDate today=LocalDate.now(ZoneId.of("Europe/Paris"));
  db.update("INSERT INTO meals(adherent_id,name,meal_type,meal_date) VALUES (?,'Dans la periode','LUNCH',?)",owner,today.minusDays(29));
  db.update("INSERT INTO meals(adherent_id,name,meal_type,meal_date) VALUES (?,'Trop ancien','LUNCH',?)",owner,today.minusDays(30));
  db.update("INSERT INTO meals(adherent_id,name,meal_type,meal_date) VALUES (?,'Futur','LUNCH',?)",owner,today.plusDays(1));
  db.update("INSERT INTO health_records(adherent_id,height_cm) VALUES (?,170)",owner);
  db.update("INSERT INTO sport_badges(adherent_id,badge_code,acquired_at) VALUES (?,'FIRST_WORKOUT',CURRENT_TIMESTAMP)",owner);
  mvc.perform(get("/api/me/history").with(user(email).roles("MEMBER"))).andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store")).andExpect(jsonPath("$.healthAvailable").value(true)).andExpect(jsonPath("$.health.length()").value(1)).andExpect(jsonPath("$.meals.length()").value(1)).andExpect(jsonPath("$.badges.length()").value(1)).andExpect(jsonPath("$.start").value(today.minusDays(29).toString()));
  String second="history-b-"+UUID.randomUUID()+"@example.test";create(second,"MEMBER");
  mvc.perform(get("/api/me/history").with(user(second).roles("MEMBER"))).andExpect(status().isOk()).andExpect(jsonPath("$.health.length()").value(0)).andExpect(jsonPath("$.meals.length()").value(0)).andExpect(jsonPath("$.badges.length()").value(0));
  String coach="history-coach-"+UUID.randomUUID()+"@example.test";create(coach,"COACH");
  mvc.perform(get("/api/me/history").with(user(coach).roles("MEMBER"))).andExpect(status().isForbidden());
  mvc.perform(get("/api/me/history")).andExpect(status().isUnauthorized());
 }
}
