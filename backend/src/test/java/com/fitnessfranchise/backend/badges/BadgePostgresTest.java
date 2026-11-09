package com.fitnessfranchise.backend.badges;

import com.fitnessfranchise.backend.auth.AccountStore;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@EnabledIfEnvironmentVariable(named="NUTRITION_TEST_DB_URL",matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={"spring.datasource.url=${NUTRITION_TEST_DB_URL}","spring.datasource.username=postgres","spring.datasource.password=",
    "spring.jpa.show-sql=false","fitness.badges.completed-sessions-enabled=true"})
@AutoConfigureMockMvc
class BadgePostgresTest {
    @Autowired AccountStore accounts;
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mvc;
    @Autowired BadgeService badges;
    @Test void thresholdsPersistenceIsolationAndConcurrentFirstLoads() throws Exception {
        String a="badge-threshold-a@example.test",b="badge-threshold-b@example.test";
        try {
            long owner=accounts.create(a,"Badge fictif A","unused").id();accounts.create(b,"Badge fictif B","unused");
            // Planned and future completion records must never count.
            jdbc.update("INSERT INTO activities(adherent_id,equipment_type,duration_minutes,distance_km,date,completed_at) VALUES (?,'TREADMILL',20,1,CURRENT_TIMESTAMP+interval '1 day',NULL),(?,'TREADMILL',20,1,CURRENT_TIMESTAMP+interval '1 day',CURRENT_TIMESTAMP+interval '1 day')",owner,owner);
            assertThat(badges.sync(a).completedSessions()).isZero();assertThat(badges.sync(a).badges()).noneMatch(BadgeService.Badge::unlocked);
            for(int n=1;n<=10;n++) {
                jdbc.update("INSERT INTO activities(adherent_id,equipment_type,duration_minutes,distance_km,date,completed_at) VALUES (?,'TREADMILL',20,1,CURRENT_TIMESTAMP-interval '1 day',CURRENT_TIMESTAMP-interval '1 hour')",owner);
                var view=badges.sync(a);assertThat(view.completedSessions()).isEqualTo(n);
                int expected=n<5?1:n<10?2:3;
                assertThat(view.badges().stream().filter(BadgeService.Badge::unlocked).count()).isEqualTo(expected);
                if(n==1 || n==5 || n==10) assertThat(view.badges().get(expected-1).acquiredAt()).isNotNull();
            }
            var dates=badges.list(a).badges().stream().map(BadgeService.Badge::acquiredAt).toList();
            badges.sync(a);assertThat(badges.list(a).badges().stream().map(BadgeService.Badge::acquiredAt).toList()).isEqualTo(dates);
            assertThat(badges.sync(b).badges()).noneMatch(BadgeService.Badge::unlocked);
            mvc.perform(get("/api/me/badges?adherentId="+owner).with(user(b))).andExpect(jsonPath("$.completedSessions").value(0));
            // Exercise concurrent INSERT attempts against the unique key, not just repeated reads.
            jdbc.update("DELETE FROM sport_badges WHERE adherent_id=?",owner);
            var executor=java.util.concurrent.Executors.newFixedThreadPool(4);
            try {
                var futures=new java.util.ArrayList<java.util.concurrent.Future<?>>();
                for(int n=0;n<8;n++) futures.add(executor.submit(()->badges.sync(a)));
                for(var future:futures) future.get(30,java.util.concurrent.TimeUnit.SECONDS);
            } finally {executor.shutdownNow();}
            assertThat(jdbc.queryForObject("SELECT count(*) FROM sport_badges WHERE adherent_id=?",Integer.class,owner)).isEqualTo(3);
            jdbc.update("DELETE FROM activities WHERE adherent_id=?",owner);
            assertThat(badges.sync(a).badges()).allMatch(BadgeService.Badge::unlocked);
        } finally {
            jdbc.update("DELETE FROM activities WHERE adherent_id IN (SELECT id FROM adherents WHERE email IN (?,?))",a,b);
            jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b);
        }
    }
    @Test void missingCompletionIntegrationNeverAwardsBadges() {
        String email="badge-no-signal@example.test";
        try {
            long owner=accounts.create(email,"Sans signal fictif","unused").id();
            var unavailable=new BadgeService(accounts,jdbc,new CompletedSessionCounter(jdbc,false));
            assertThat(unavailable.sync(email).completionAvailable()).isFalse();
            assertThat(unavailable.sync(email).completedSessions()).isNull();
            assertThat(jdbc.queryForObject("SELECT count(*) FROM sport_badges WHERE adherent_id=?",Integer.class,owner)).isZero();
        } finally {jdbc.update("DELETE FROM adherents WHERE email=?",email);}
    }
}
