package com.fitnessfranchise.backend.badges;

import com.fitnessfranchise.backend.auth.AccountStore;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.transaction.support.TransactionTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@EnabledIfEnvironmentVariable(named="NUTRITION_TEST_DB_URL",matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={"spring.datasource.url=${NUTRITION_TEST_DB_URL}","spring.datasource.username=postgres","spring.datasource.password=","spring.jpa.show-sql=false","fitness.badges.completed-sessions-enabled=true"})
@AutoConfigureMockMvc
class BadgePostgresTest {
    @Autowired JdbcTemplate db;@Autowired MockMvc mvc;@Autowired ObjectMapper json;@Autowired PasswordEncoder encoder;
    @Autowired BadgeService badges;@Autowired WorkoutSessionService sessions;@Autowired AccountStore accounts;
    @Autowired org.springframework.transaction.PlatformTransactionManager transactions;
    String ae,be,ce;long a,b,c;final String password="Badges-fictif-2026!";
    LocalDate today(){return LocalDate.now(ZoneId.of("Europe/Paris"));}
    @BeforeEach void fixture(){String suffix=UUID.randomUUID().toString();ae="badge-a-"+suffix+"@example.test";be="badge-b-"+suffix+"@example.test";ce="badge-c-"+suffix+"@example.test";a=create(ae,"MEMBER");b=create(be,"MEMBER");c=create(ce,"COACH");db.update("INSERT INTO coach_assignments(member_id,coach_id) VALUES (?,?)",a,c);}
    long create(String email,String role){return db.queryForObject("INSERT INTO adherents(email,display_name,password_hash,role) VALUES (?,'Badge fictif',?,?) RETURNING id",Long.class,email,encoder.encode(password),role);}
    @AfterEach void cleanup(){
        db.update("DELETE FROM badge_sessions WHERE adherent_id IN (?,?)",a,b);
        db.update("DELETE FROM training_results WHERE exercise_id IN (SELECT e.id FROM training_exercises e JOIN training_programs p ON p.id=e.program_id WHERE p.member_id IN (?,?))",a,b);
        db.update("DELETE FROM training_exercises WHERE program_id IN (SELECT id FROM training_programs WHERE member_id IN (?,?))",a,b);
        db.update("DELETE FROM training_programs WHERE member_id IN (?,?)",a,b);
        db.update("DELETE FROM activities WHERE adherent_id IN (?,?)",a,b);db.update("DELETE FROM coach_assignments WHERE member_id IN (?,?)",a,b);db.update("DELETE FROM adherents WHERE id IN (?,?,?)",a,b,c);
    }
    long activity(String email,LocalDate date)throws Exception{
        mvc.perform(post("/api/activities").with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"equipmentType\":\"TREADMILL\",\"durationMinutes\":20,\"distanceKm\":1,\"date\":\""+date+"T00:00:00\"}")).andExpect(status().isAccepted());
        var rows=json.readTree(mvc.perform(get("/api/activities").with(user(email).roles("MEMBER"))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());long id=0;for(var row:rows)id=Math.max(id,row.get("id").asLong());return id;
    }
    long program()throws Exception{
        var response=mvc.perform(post("/api/training/programs").with(user(ce).roles("COACH")).with(csrf()).contentType("application/json").content("{\"memberId\":"+a+",\"title\":\"Programme fictif\",\"scheduledDate\":\""+today()+"\",\"exercises\":[{\"name\":\"Squat\",\"sets\":3,\"repetitions\":10,\"weightKg\":20},{\"name\":\"Tirage\",\"sets\":3,\"repetitions\":10,\"weightKg\":20}]}")).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();return json.readTree(response).get("id").asLong();
    }
    void result(long exercise,boolean completed,LocalDate date)throws Exception{mvc.perform(put("/api/training/exercises/"+exercise+"/result").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"completed\":"+completed+",\"sets\":3,\"repetitions\":10,\"weightKg\":20,\"performedDate\":\""+date+"\"}")).andExpect(status().isNoContent());}
    WorkoutSessionService.Result complete(List<Long> ids,Long program)throws Exception{
        var response=mvc.perform(post("/api/me/badges/sessions/complete").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content(json.writeValueAsString(new WorkoutSessionController.Completion(ids,program)))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();return json.readValue(response,WorkoutSessionService.Result.class);
    }
    @Test void realActivitiesThresholdsPersistenceIdempotenceAndHistoricalAwards()throws Exception{
        assertThat(badges.sync(ae).completedSessions()).isZero();
        long future=activity(ae,today().plusDays(1));mvc.perform(post("/api/me/badges/sessions/complete").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"activityIds\":["+future+"]}")).andExpect(status().isBadRequest());
        for(int n=1;n<=11;n++){long id=activity(ae,today().minusDays(1));assertThat(badges.list(ae).completedSessions()).isEqualTo(n-1);var response=complete(List.of(id),null);assertThat(response.after().completedSessions()).isEqualTo(n);assertThat(response.after().badges().stream().filter(BadgeService.Badge::unlocked).count()).isEqualTo(n<5?1:n<10?2:3);assertThat(complete(List.of(id),null).after().completedSessions()).isEqualTo(n);}
        var dates=badges.list(ae).badges().stream().map(BadgeService.Badge::acquiredAt).toList();for(var session:sessions.list(ae))sessions.change(ae,session.id(),WorkoutSessionController.State.DELETED);
        assertThat(badges.sync(ae).completedSessions()).isZero();assertThat(badges.list(ae).badges()).allMatch(BadgeService.Badge::unlocked);assertThat(badges.list(ae).badges().stream().map(BadgeService.Badge::acquiredAt).toList()).isEqualTo(dates);assertThat(badges.list(be).completedSessions()).isZero();
    }
    @Test void coachExercisesAreNotSessionsAndExplicitSourcesDoNotDoubleCount()throws Exception{
        long p=program();var exercises=db.queryForList("SELECT id FROM training_exercises WHERE program_id=? ORDER BY id",Long.class,p);
        result(exercises.get(0),true,today());mvc.perform(post("/api/me/badges/sessions/complete").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"programId\":"+p+"}")).andExpect(status().isBadRequest());
        result(exercises.get(1),true,today().minusDays(1));mvc.perform(post("/api/me/badges/sessions/complete").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"programId\":"+p+"}")).andExpect(status().isBadRequest());
        result(exercises.get(1),true,today());assertThat(badges.sync(ae).completedSessions()).isZero();long x=activity(ae,today().minusDays(1));long y=activity(ae,today().minusDays(1));
        // A single real session with multiple activities, and a distinct program session.
        complete(List.of(x,y),null);var first=complete(List.of(),p);assertThat(first.after().completedSessions()).isEqualTo(2);var session=first.sessions().stream().filter(s->s.programIds().contains(p)).findFirst().orElseThrow();
        result(exercises.get(1),true,today());assertThat(badges.list(ae).completedSessions()).isEqualTo(2);
        result(exercises.get(1),false,today());assertThat(badges.list(ae).completedSessions()).isEqualTo(1);assertThat(sessions.list(ae).stream().filter(s->s.id()==session.id()).findFirst().orElseThrow().status()).isEqualTo("NEEDS_CONFIRMATION");
        result(exercises.get(1),true,today());long z=activity(ae,today());var linked=complete(List.of(z),p);assertThat(linked.after().completedSessions()).isEqualTo(2);assertThat(linked.sessions().size()).isEqualTo(2);
        assertThat(complete(List.of(z),p).after().completedSessions()).isEqualTo(2);mvc.perform(post("/api/me/badges/sessions/complete").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"programId\":"+p+"}")).andExpect(status().isConflict());
        sessions.change(ae,session.id(),WorkoutSessionController.State.CANCELLED);assertThat(badges.list(ae).completedSessions()).isEqualTo(1);
    }
    @Test void authenticationCsrfOwnershipAndNoCounterSpoofing()throws Exception{
        long id=activity(ae,today().minusDays(1));long other=activity(be,today().minusDays(1));
        mvc.perform(get("/api/me/badges")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/me/badges/sessions/complete").with(user(ae).roles("MEMBER")).contentType("application/json").content("{}")).andExpect(status().isForbidden());
        mvc.perform(get("/api/me/badges").with(user(ce).roles("COACH"))).andExpect(status().isForbidden());mvc.perform(get("/api/me/badges/sessions").with(user(ce).roles("COACH"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/me/badges/sessions/complete").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"activityIds\":["+other+"]}")).andExpect(status().isNotFound());
        mvc.perform(post("/api/me/badges/sync").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"completedSessions\":999,\"adherentId\":"+b+"}")).andExpect(jsonPath("$.completedSessions").value(0));
        var done=complete(List.of(id),null);long session=done.sessions().getFirst().id();mvc.perform(put("/api/me/badges/sessions/"+session+"/state").with(user(be).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"status\":\"DELETED\"}")).andExpect(status().isNotFound());
        var login=(MockHttpSession)mvc.perform(post("/api/auth/login").with(csrf()).param("email",ae).param("password",password)).andExpect(status().isOk()).andReturn().getRequest().getSession(false);
        mvc.perform(get("/api/me/badges").session(login)).andExpect(jsonPath("$.completedSessions").value(1));mvc.perform(post("/api/auth/logout").session(login).with(csrf())).andExpect(status().isNoContent());mvc.perform(get("/api/me/badges")).andExpect(status().isUnauthorized());
    }
    @Test void concurrentCompletionsAndSyncsAreIdempotent()throws Exception{
        long activity=activity(ae,today().minusDays(1));var executor=Executors.newFixedThreadPool(4);
        try{var jobs=new ArrayList<Future<?>>();for(int n=0;n<12;n++)jobs.add(executor.submit(()->sessions.complete(ae,new WorkoutSessionController.Completion(List.of(activity),null))));for(var job:jobs)job.get(20,TimeUnit.SECONDS);
            jobs.clear();for(int n=0;n<8;n++)jobs.add(executor.submit(()->badges.sync(ae)));for(var job:jobs)job.get(20,TimeUnit.SECONDS);
        }finally{executor.shutdownNow();}
        assertThat(sessions.list(ae)).hasSize(1);assertThat(badges.list(ae).completedSessions()).isEqualTo(1);assertThat(db.queryForObject("SELECT count(*) FROM sport_badges WHERE adherent_id=?",Integer.class,a)).isEqualTo(1);
    }
    @Test void correctionAndCancellationSerializeWithCompletionAndSync()throws Exception{
        long p=program();var exercises=db.queryForList("SELECT id FROM training_exercises WHERE program_id=? ORDER BY id",Long.class,p);for(long ex:exercises)result(ex,true,today());complete(List.of(),p);
        var executor=Executors.newSingleThreadExecutor();var started=new CountDownLatch(1);var release=new CountDownLatch(1);
        try{var correction=executor.submit(()->new TransactionTemplate(transactions).execute(status->{var before=sessions.beforeResultChange(a,exercises.getFirst());db.update("UPDATE training_results SET completed=false WHERE exercise_id=?",exercises.getFirst());sessions.afterResultChange(exercises.getFirst(),before);started.countDown();try{release.await(10,TimeUnit.SECONDS);}catch(InterruptedException e){Thread.currentThread().interrupt();throw new RuntimeException(e);}return null;}));assertThat(started.await(5,TimeUnit.SECONDS)).isTrue();
            var other=Executors.newSingleThreadExecutor();try{var sync=other.submit(()->badges.sync(ae));assertThatThrownBy(()->sync.get(150,TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);release.countDown();correction.get(10,TimeUnit.SECONDS);assertThat(sync.get(10,TimeUnit.SECONDS).completedSessions()).isZero();}finally{other.shutdownNow();}
        }finally{release.countDown();executor.shutdownNow();}
        assertThat(badges.list(ae).badges().getFirst().unlocked()).isTrue();
    }
    @Test void correctionBlocksAConcurrentStaleCompletion()throws Exception{
        long p=program();var exercises=db.queryForList("SELECT id FROM training_exercises WHERE program_id=? ORDER BY id",Long.class,p);for(long ex:exercises)result(ex,true,today());complete(List.of(),p);
        var executor=Executors.newFixedThreadPool(2);var entered=new CountDownLatch(1);var release=new CountDownLatch(1);
        try{var correction=executor.submit(()->new TransactionTemplate(transactions).execute(status->{var before=sessions.beforeResultChange(a,exercises.getFirst());db.update("UPDATE training_results SET completed=false WHERE exercise_id=?",exercises.getFirst());sessions.afterResultChange(exercises.getFirst(),before);entered.countDown();try{release.await(10,TimeUnit.SECONDS);}catch(InterruptedException e){Thread.currentThread().interrupt();throw new RuntimeException(e);}return null;}));assertThat(entered.await(5,TimeUnit.SECONDS)).isTrue();var stale=executor.submit(()->sessions.complete(ae,new WorkoutSessionController.Completion(List.of(),p)));
            assertThatThrownBy(()->stale.get(150,TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);release.countDown();correction.get(10,TimeUnit.SECONDS);assertThatThrownBy(()->stale.get(10,TimeUnit.SECONDS)).isInstanceOf(ExecutionException.class).hasCauseInstanceOf(org.springframework.web.server.ResponseStatusException.class);assertThat(badges.list(ae).completedSessions()).isZero();
        }finally{release.countDown();executor.shutdownNow();}
    }
    @Test void cancellationCommitsBeforeConcurrentCatchUp()throws Exception{
        long source=activity(ae,today().minusDays(1));long session=complete(List.of(source),null).sessions().getFirst().id();var dates=badges.list(ae).badges().stream().map(BadgeService.Badge::acquiredAt).toList();
        var executor=Executors.newFixedThreadPool(2);var entered=new CountDownLatch(1);var release=new CountDownLatch(1);
        try{var cancel=executor.submit(()->new TransactionTemplate(transactions).execute(status->{sessions.change(ae,session,WorkoutSessionController.State.CANCELLED);entered.countDown();try{release.await(10,TimeUnit.SECONDS);}catch(InterruptedException e){Thread.currentThread().interrupt();throw new RuntimeException(e);}return null;}));assertThat(entered.await(5,TimeUnit.SECONDS)).isTrue();var sync=executor.submit(()->badges.sync(ae));assertThatThrownBy(()->sync.get(150,TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);release.countDown();cancel.get(10,TimeUnit.SECONDS);assertThat(sync.get(10,TimeUnit.SECONDS).completedSessions()).isZero();assertThat(badges.list(ae).badges().stream().map(BadgeService.Badge::acquiredAt).toList()).isEqualTo(dates);
        }finally{release.countDown();executor.shutdownNow();}
    }
    @Test void disabledSignalNeverAwardsAndDoesNotUseFixtureCompletedAt(){var unavailable=new BadgeService(accounts,db,new CompletedSessionCounter(db,false));assertThat(unavailable.sync(ae).completedSessions()).isNull();assertThat(db.queryForObject("SELECT count(*) FROM sport_badges WHERE adherent_id=?",Integer.class,a)).isZero();}
}
