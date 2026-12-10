package com.fitnessfranchise.backend.health;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.nutrition.NutritionService;
import com.fitnessfranchise.backend.nutrition.NutritionController.Goals;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;
import static com.fitnessfranchise.backend.health.MedicalRecordController.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@EnabledIfEnvironmentVariable(named="HEALTH_TEST_DB_URL", matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={"spring.datasource.url=${HEALTH_TEST_DB_URL}","spring.datasource.username=postgres","spring.datasource.password=","spring.jpa.show-sql=false"})
@AutoConfigureMockMvc
class HealthSharingPostgresTest {
    @Autowired JdbcTemplate db;
    @Autowired HealthSharingService sharing;
    @Autowired MedicalRecordService medical;
    @Autowired NutritionService nutrition;
    @Autowired PasswordEncoder encoder;
    @Autowired MockMvc mvc;
    @Autowired org.springframework.transaction.PlatformTransactionManager transactions;
    long a,b,c,d;String ae,be,ce,de;
    final String password="Sante-fictif-2026!";
    BigDecimal n(String value){return new BigDecimal(value);}
    @BeforeEach void fixture(){
        String suffix=UUID.randomUUID().toString();ae="health-a-"+suffix+"@example.test";be="health-b-"+suffix+"@example.test";ce="health-c-"+suffix+"@example.test";de="health-d-"+suffix+"@example.test";
        a=create(ae,"MEMBER");b=create(be,"MEMBER");c=create(ce,"COACH");d=create(de,"COACH");
        db.update("INSERT INTO public.coach_assignments(member_id,coach_id) VALUES (?,?)",a,c);
        assertThat(sharing.available()).as("Approved revocation trigger must be installed on isolated DB").isTrue();
        medical.update(ae,new Measurements(n("170"),n("65")));
    }
    long create(String email,String role){return db.queryForObject("INSERT INTO public.adherents(display_name,email,password_hash,role) VALUES ('Compte fictif santé',?,?,?) RETURNING id",Long.class,email,encoder.encode(password),role);}
    @AfterEach void cleanup(){
        if(a!=0)db.update("DELETE FROM public.coach_assignments WHERE member_id IN (?,?)",a,b);
        db.update("DELETE FROM public.adherents WHERE id IN (?,?,?,?)",a,b,c,d);
    }
    HealthSharingController.Choice yes(){return new HealthSharingController.Choice(c,true);}
    HealthSharingController.Choice no(){return new HealthSharingController.Choice(c,false);}
    void expectStatus(Runnable call,int code){assertThatThrownBy(call::run).isInstanceOfSatisfying(ResponseStatusException.class,e->assertThat(e.getStatusCode().value()).isEqualTo(code));}
    MockHttpSession login(String email)throws Exception{return (MockHttpSession)mvc.perform(post("/api/auth/login").with(csrf()).param("email",email).param("password",password)).andExpect(status().isOk()).andReturn().getRequest().getSession(false);}

    @Test void privateByDefaultSelectiveReadAndRoleOwnershipChecks(){
        var injury=medical.add(ae,new ItemRequest(Category.INJURY,"Blessure : Entorse fictive\nNote : Note fictive privée"));
        medical.add(ae,new ItemRequest(Category.ALLERGY,"Autre entrée fictive privée"));
        var initial=sharing.read(ce,a);assertThat(initial.measurements()).isEmpty();assertThat(initial.items()).isEmpty();assertThat(initial.nutrition()).isEmpty();
        sharing.choose(ae,"measurement","heightCm",yes());var first=sharing.read(ce,a);
        assertThat(first.measurements()).containsOnlyKeys("heightCm");assertThat(first.bmi()).isNull();assertThat(first.items()).isEmpty();
        sharing.choose(ae,"item",Long.toString(injury.id()),yes());assertThat(sharing.read(ce,a).items()).containsExactly(injury);
        sharing.choose(ae,"measurement","weightKg",yes());assertThat(sharing.read(ce,a).bmi()).isNotNull();
        expectStatus(()->sharing.read(de,a),404);expectStatus(()->sharing.read(be,a),403);expectStatus(()->sharing.state(ce),403);
        expectStatus(()->medical.get(ce),403);expectStatus(()->medical.update(ce,new Measurements(n("180"),n("70"))),403);
        expectStatus(()->sharing.choose(be,"item",Long.toString(injury.id()),new HealthSharingController.Choice(c,true)),409);
        var foreign=medical.add(be,new ItemRequest(Category.ALLERGY,"Fictif B"));
        expectStatus(()->sharing.choose(ae,"item",Long.toString(foreign.id()),yes()),404);
        expectStatus(()->sharing.choose(ae,"measurement","heightCm",new HealthSharingController.Choice(d,true)),409);
    }
    @Test void blockedMemberIsHiddenFromCoachAndHealthReadsAreRejected(){
        sharing.choose(ae,"measurement","heightCm",yes());
        db.update("UPDATE public.adherents SET blocked=TRUE WHERE id=?",a);
        assertThat(sharing.members(ce)).noneMatch(member->member.id()==a);
        expectStatus(()->sharing.read(ce,a),404);
    }

    @Test void changesClearOnlyAffectedMedicalConsentsAndDeletionCascades(){
        var injury=medical.add(ae,new ItemRequest(Category.INJURY,"Fictif"));
        sharing.choose(ae,"measurement","heightCm",yes());sharing.choose(ae,"measurement","weightKg",yes());sharing.choose(ae,"item",Long.toString(injury.id()),yes());
        medical.update(ae,new Measurements(n("170.00"),n("65.0")));assertThat(sharing.state(ae).measurements()).hasSize(2);
        medical.update(ae,new Measurements(n("171"),n("65")));assertThat(sharing.state(ae).measurements()).containsExactly("weightKg");
        medical.edit(ae,injury.id(),new ItemRequest(Category.INJURY,"Fictif modifié"));assertThat(sharing.state(ae).items()).isEmpty();
        sharing.choose(ae,"item",Long.toString(injury.id()),yes());medical.delete(ae,injury.id());assertThat(db.queryForObject("SELECT count(*) FROM public.health_item_shares WHERE item_id=?",Integer.class,injury.id())).isZero();
        medical.update(ae,new Measurements(n("171"),null));assertThat(sharing.state(ae).measurements()).isEmpty();
    }
    @Test void nutritionUsesExistingTotalsAndFiltersEveryMetricGoalsAndHistory()throws Exception{
        LocalDate today=LocalDate.now(ZoneId.of("Europe/Paris"));var member=login(ae);
        String body="{\"name\":\"Plat fictif\",\"type\":\"LUNCH\",\"date\":\""+today+"\",\"portions\":2,\"consumedPortions\":1,\"foods\":[{\"foodId\":20444,\"grams\":140},{\"foodId\":11477,\"grams\":400}]}";
        mvc.perform(post("/api/me/meals").session(member).with(csrf()).contentType("application/json").content(body)).andExpect(status().isCreated());
        nutrition.saveGoals(ae,new Goals(n("2000"),n("100"),n("250"),n("65")));
        sharing.choose(ae,"nutrition","goals",yes());sharing.choose(ae,"nutrition","history",yes());assertThat(sharing.read(ce,a).nutrition()).isEmpty();assertThat(sharing.read(ce,a).goals()).isEmpty();
        sharing.choose(ae,"nutrition","history",no());
        for(String metric:List.of("calories","protein","carbs","fat")){
            sharing.choose(ae,"nutrition",metric,yes());var result=sharing.read(ce,a);
            assertThat(result.nutrition()).hasSize(1);assertThat(result.nutrition().getFirst().date()).isEqualTo(today);assertThat(result.nutrition().getFirst().totals()).containsOnlyKeys(metric);assertThat(result.goals()).containsOnlyKeys(metric);
            assertThat(result.nutrition().getFirst().totals().get(metric)).isEqualTo(nutrition.history(ae,today).days().getLast().totals().get(metric));
            sharing.choose(ae,"nutrition",metric,no());
        }
        sharing.choose(ae,"nutrition","calories",yes());sharing.choose(ae,"nutrition","history",yes());var history=sharing.read(ce,a);
        assertThat(history.nutrition()).hasSize(7);assertThat(history.nutrition().getLast().totals().get("calories").value()).isEqualByComparingTo("289.5");
        assertThat(history.nutrition()).allSatisfy(day->assertThat(day.totals()).containsOnlyKeys("calories"));
        var coach=login(ce);mvc.perform(get("/api/coach/health/members/"+a).session(coach)).andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store"))
            .andExpect(jsonPath("$.nutrition[6].totals.calories.value").value(289.5)).andExpect(jsonPath("$.nutrition[6].totals.protein").doesNotExist()).andExpect(jsonPath("$.foods").doesNotExist()).andExpect(jsonPath("$.meals").doesNotExist()).andExpect(jsonPath("$.favorites").doesNotExist());
        sharing.revoke(ae);assertThat(sharing.read(ce,a).nutrition()).isEmpty();assertThat(sharing.state(ae).nutrition()).isEmpty();
    }
    @Test void assignmentRoundTripAndUnlinkNeverRestorePermissions(){
        sharing.choose(ae,"measurement","heightCm",yes());sharing.choose(ae,"nutrition","calories",yes());
        db.update("UPDATE public.coach_assignments SET coach_id=? WHERE member_id=?",d,a);expectStatus(()->sharing.read(ce,a),404);assertThat(sharing.read(de,a).measurements()).isEmpty();
        expectStatus(()->sharing.choose(ae,"measurement","heightCm",yes()),409);
        db.update("UPDATE public.coach_assignments SET coach_id=? WHERE member_id=?",c,a);assertThat(sharing.read(ce,a).measurements()).isEmpty();assertThat(sharing.read(ce,a).nutrition()).isEmpty();
        sharing.choose(ae,"measurement","heightCm",yes());db.update("DELETE FROM public.coach_assignments WHERE member_id=?",a);assertThat(sharing.state(ae).coach()).isNull();
        db.update("INSERT INTO public.coach_assignments(member_id,coach_id) VALUES (?,?)",a,c);assertThat(sharing.state(ae).measurements()).isEmpty();
    }
    @Test void realSessionsCsrfAndCoachWritesDenied()throws Exception{
        var member=login(ae);var coach=login(ce);var otherCoach=login(de);var other=login(be);
        mvc.perform(get("/api/me/health/sharing")).andExpect(status().isUnauthorized());
        String choice="{\"expectedCoachId\":"+c+",\"shared\":true}";
        mvc.perform(put("/api/me/health/sharing/measurements/heightCm").session(member).contentType("application/json").content(choice)).andExpect(status().isForbidden());
        mvc.perform(put("/api/me/health/sharing/measurements/heightCm").session(member).with(csrf()).contentType("application/json").content(choice)).andExpect(status().isOk());
        mvc.perform(get("/api/coach/health/members/"+a).session(otherCoach)).andExpect(status().isNotFound());
        mvc.perform(get("/api/coach/health/members/"+a).session(other)).andExpect(status().isForbidden());
        mvc.perform(put("/api/me/health").session(coach).with(csrf()).contentType("application/json").content("{\"heightCm\":180}")).andExpect(status().isForbidden());
        mvc.perform(put("/api/me/health/sharing/measurements/heightCm").session(coach).with(csrf()).contentType("application/json").content(choice)).andExpect(status().isForbidden());
        mvc.perform(put("/api/coach/health/members/"+a).session(coach).with(csrf()).contentType("application/json").content("{}")).andExpect(status().isMethodNotAllowed());
        mvc.perform(post("/api/auth/logout").session(member).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/me/health/sharing")).andExpect(status().isUnauthorized());
        var fresh=login(ae);mvc.perform(get("/api/me/health/sharing").session(fresh)).andExpect(jsonPath("$.measurements[0]").value("heightCm"));
    }
    @Test void concurrentCoachChangeSerializesAndRejectsStaleGrant()throws Exception{
        var executor=Executors.newSingleThreadExecutor();
        try(var connection=db.getDataSource().getConnection()){
            connection.setAutoCommit(false);
            try(var update=connection.prepareStatement("UPDATE public.coach_assignments SET coach_id=? WHERE member_id=?")){update.setLong(1,d);update.setLong(2,a);update.executeUpdate();}
            var started=new CountDownLatch(1);
            var future=executor.submit(()->{started.countDown();expectStatus(()->sharing.choose(ae,"measurement","heightCm",yes()),409);});
            assertThat(started.await(2,TimeUnit.SECONDS)).isTrue();
            assertThatThrownBy(()->future.get(200,TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);
            connection.commit();future.get(5,TimeUnit.SECONDS);
            assertThat(sharing.read(de,a).measurements()).isEmpty();
        }finally{executor.shutdownNow();}
    }
    @Test void missingActiveRevocationGuardFailsClosedAndStillAllowsPersonalRecordAndRevocation(){
        sharing.choose(ae,"measurement","heightCm",yes());
        db.execute("ALTER TABLE public.coach_assignments DISABLE TRIGGER health_assignment_revocation");
        try {
            assertThat(sharing.state(ae).available()).isFalse();
            expectStatus(()->sharing.choose(ae,"measurement","heightCm",yes()),503);
            expectStatus(()->sharing.read(ce,a),503);
            assertThat(medical.get(ae).heightCm()).isEqualByComparingTo("170");
            sharing.revoke(ae);
        } finally { db.execute("ALTER TABLE public.coach_assignments ENABLE TRIGGER health_assignment_revocation"); }
        assertThat(sharing.state(ae).measurements()).isEmpty();
    }
    @Test void revocationWaitsForInFlightReadAndNextReadIsPrivate()throws Exception{
        sharing.choose(ae,"measurement","heightCm",yes());
        var executor=Executors.newFixedThreadPool(2);var entered=new CountDownLatch(1);var finish=new CountDownLatch(1);
        try {
            var read=executor.submit(()->new org.springframework.transaction.support.TransactionTemplate(transactions).execute(transaction->{
                var result=sharing.read(ce,a);entered.countDown();
                try { if(!finish.await(5,TimeUnit.SECONDS))throw new IllegalStateException("Timed out waiting for isolated read"); }
                catch(InterruptedException e){Thread.currentThread().interrupt();throw new IllegalStateException(e);}
                return result;
            }));
            assertThat(entered.await(5,TimeUnit.SECONDS)).isTrue();
            var revoked=executor.submit(()->sharing.revoke(ae));
            assertThatThrownBy(()->revoked.get(200,TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);
            finish.countDown();assertThat(read.get(5,TimeUnit.SECONDS).measurements()).containsOnlyKeys("heightCm");revoked.get(5,TimeUnit.SECONDS);
            assertThat(sharing.read(ce,a).measurements()).isEmpty();
        } finally { finish.countDown();executor.shutdownNow(); }
    }
}
