package com.fitnessfranchise.backend.training;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.web.server.ResponseStatusException;
import java.sql.Connection;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import static com.fitnessfranchise.backend.training.TrainingModels.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

/** Real PostgreSQL migration/repository tests, restricted to a dedicated disposable database.
 * Account lookup is mocked; HTTP/session/CSRF are covered separately in TrainingApiTest.
 */
@EnabledIfEnvironmentVariable(named="TRAINING_TEST_DB_URL",matches="jdbc:postgresql://(?:localhost|127\\.0\\.0\\.1):[0-9]+/fitness_franchise_training_test(?:_clean)?")
class TrainingPostgresIntegrationTest {
    static DriverManagerDataSource source;
    Connection connection;
    JdbcTemplate db;
    TrainingRepository repository;
    TrainingService service;
    @BeforeAll static void schema() throws Exception {
        source=new DriverManagerDataSource(System.getenv("TRAINING_TEST_DB_URL"),
            System.getenv().getOrDefault("TRAINING_TEST_DB_USER","training_test"),
            System.getenv().getOrDefault("TRAINING_TEST_DB_PASSWORD",""));
        var jdbc=new JdbcTemplate(source);
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS public.adherents(
                id BIGINT PRIMARY KEY,
                email VARCHAR(255) NOT NULL UNIQUE,
                display_name VARCHAR(100) NOT NULL,
                role VARCHAR(20) NOT NULL,
                blocked BOOLEAN NOT NULL DEFAULT FALSE
            )
            """);
        jdbc.execute("ALTER TABLE public.adherents ADD COLUMN IF NOT EXISTS blocked BOOLEAN NOT NULL DEFAULT FALSE");
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS public.coach_assignments(
                member_id BIGINT PRIMARY KEY REFERENCES public.adherents(id),
                coach_id BIGINT NOT NULL REFERENCES public.adherents(id),
                assigned_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CHECK (member_id <> coach_id)
            )
            """);
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS public.coach_password_setup(
                adherent_id BIGINT PRIMARY KEY REFERENCES public.adherents(id)
            )
            """);

        String reconciliation=java.nio.file.Files.readString(
            java.nio.file.Path.of("../database/migrations/reconcile_coach_members.sql"));
        try (var c=source.getConnection();var statement=c.createStatement()) {
            statement.execute(reconciliation);
        }
        if (jdbc.queryForObject("SELECT count(*) FROM public.adherents WHERE id IN (900000001,900000002)",Integer.class) != 0) {
            throw new IllegalStateException("Training test database contains reconciliation fixture IDs");
        }
        jdbc.update("""
            INSERT INTO public.adherents(id,email,display_name,role,blocked)
            VALUES (900000001,'migration-coach@example.test','Migration Coach','COACH',FALSE),
                   (900000002,'migration-member@example.test','Migration Member','MEMBER',FALSE)
            """);
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS public.coach_members(
                member_id BIGINT PRIMARY KEY REFERENCES public.adherents(id),
                coach_id BIGINT NOT NULL REFERENCES public.adherents(id),
                CHECK (member_id <> coach_id)
            )
            """);
        jdbc.update("INSERT INTO public.coach_members(member_id,coach_id) VALUES (900000002,900000001)");
        try (var c=source.getConnection();var statement=c.createStatement()) {
            statement.execute(reconciliation);
            if (jdbc.queryForObject("SELECT count(*) FROM public.coach_assignments WHERE member_id=900000002 AND coach_id=900000001",Integer.class) != 1
                    || Boolean.TRUE.equals(jdbc.queryForObject(
                        "SELECT to_regclass('public.coach_members') IS NOT NULL",Boolean.class))) {
                throw new IllegalStateException("Legacy attribution was not moved to coach_assignments");
            }
        } finally {
            jdbc.update("DELETE FROM public.coach_assignments WHERE member_id=900000002");
            jdbc.update("DELETE FROM public.adherents WHERE id IN (900000001,900000002)");
        }
        if (jdbc.queryForObject("SELECT count(*) FROM public.coach_assignments WHERE member_id=900000002 AND coach_id=900000001",Integer.class) != 0) {
            throw new IllegalStateException("Reconciliation test fixture was not fully removed");
        }
        String migration=java.nio.file.Files.readString(
            java.nio.file.Path.of("../database/migrations/sprint3_training.sql"));
        try (var c=source.getConnection();var statement=c.createStatement()) {
            statement.execute(migration);
            statement.execute(migration);
        }

        Boolean legacyRelationExists=jdbc.queryForObject(
            "SELECT to_regclass('public.coach_members') IS NOT NULL",Boolean.class);
        if (Boolean.TRUE.equals(legacyRelationExists)) {
            throw new IllegalStateException("Training migration must not create coach_members");
        }
    }
    @BeforeEach void setup() throws Exception {
        connection=source.getConnection(); connection.setAutoCommit(false);
        db=new JdbcTemplate(new SingleConnectionDataSource(connection,true));
        db.update("""
            INSERT INTO public.adherents(id,email,display_name,role,blocked)
            VALUES (1,'1@example.test','Coach A','COACH',FALSE),(2,'2@example.test','Member A','MEMBER',FALSE),
                   (3,'3@example.test','Member B','MEMBER',FALSE),(4,'4@example.test','Coach B','COACH',FALSE)
            """);
        db.update("INSERT INTO public.coach_assignments(member_id,coach_id) VALUES (2,1),(3,4)");
        repository=new TrainingRepository(db);
        var accounts=mock(AccountStore.class);
        for (long id=1;id<=4;id++) {
            Role role=(id==1 || id==4) ? Role.COACH : Role.MEMBER;
            when(accounts.findByEmail(id+"@example.test")).thenReturn(Optional.of(new AccountStore.Account(id,id+"@example.test","Test","hash",null,null,null,role)));
        }
        service=new TrainingService(accounts,repository);
    }
    @AfterEach void rollback() throws Exception { if(connection!=null) { connection.rollback(); connection.close(); } }
    ProgramRequest program(long member) {
        return new ProgramRequest(member,"Force",LocalDate.of(2026,11,1),"Repos 60 secondes",List.of(
            new ExerciseRequest("Squat",3,10,BigDecimal.valueOf(20)),new ExerciseRequest("Presse",4,8,BigDecimal.valueOf(30))));
    }
    @Test void programsAndResultsPersistAndRemainIsolated() {
        long id=service.create("1@example.test",program(2));
        service.create("4@example.test",program(3));
        assertThat(service.context("1@example.test").members()).extracting(Member::id).containsExactly(2L);
        assertThat(service.programs("2@example.test")).extracting(Program::id).containsExactly(id);
        var p=service.programs("2@example.test").getFirst();
        assertThat(p.exercises()).extracting(Exercise::name).containsExactly("Squat","Presse");
        long exercise=p.exercises().getFirst().id();
        assertThatThrownBy(() -> service.saveResult("3@example.test",exercise,new ResultRequest(true,3,10,BigDecimal.TEN,LocalDate.of(2026,11,1))))
            .isInstanceOf(ResponseStatusException.class).hasMessageContaining("404");
        for (int weight:List.of(20,25)) service.saveResult("2@example.test",exercise,new ResultRequest(true,3,10,BigDecimal.valueOf(weight),LocalDate.of(2026,11,1)));
        var result=service.programs("1@example.test").getFirst().exercises().getFirst().result();
        assertThat(result.completed()).isTrue();
        assertThat(result.weightKg()).isEqualByComparingTo("25");
        assertThat(db.queryForObject("SELECT count(*) FROM public.training_results WHERE exercise_id=?",Integer.class,exercise)).isEqualTo(1);
        assertThat(service.programs("3@example.test")).noneMatch(x -> x.id()==id);
    }
    @Test void reassigningMemberRevokesFormerCoachAccessButPreservesMemberHistory() {
        long id=service.create("1@example.test",program(2));
        db.update("UPDATE public.coach_assignments SET coach_id=4 WHERE member_id=2");
        assertThat(service.context("1@example.test").members()).isEmpty();
        assertThat(service.programs("1@example.test")).isEmpty();
        assertThat(service.programs("4@example.test")).isEmpty();
        assertThat(service.programs("2@example.test")).extracting(Program::id).containsExactly(id);
        assertThatThrownBy(() -> service.create("1@example.test",program(2))).isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
    }

    @Test void removingAssignmentRevokesCoachAccessButPreservesMemberHistory() {
        long id=service.create("1@example.test",program(2));
        db.update("DELETE FROM public.coach_assignments WHERE member_id=2");
        assertThat(service.context("1@example.test").members()).isEmpty();
        assertThat(service.programs("1@example.test")).isEmpty();
        assertThat(service.programs("2@example.test")).extracting(Program::id).containsExactly(id);
        assertThatThrownBy(() -> service.create("1@example.test",program(2)))
            .isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
    }

    @Test void blockedMembersAndCoachesCannotReadOrCreatePrograms() {
        long id=service.create("1@example.test",program(2));
        long exercise=service.programs("2@example.test").getFirst().exercises().getFirst().id();
        db.update("UPDATE public.adherents SET blocked=TRUE WHERE id=2");
        assertThat(service.context("1@example.test").members()).isEmpty();
        assertThat(service.programs("1@example.test")).isEmpty();
        assertThat(service.programs("2@example.test")).isEmpty();
        assertThatThrownBy(() -> service.create("1@example.test",program(2)))
            .isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
        assertThatThrownBy(() -> service.saveResult("2@example.test",exercise,
            new ResultRequest(true,3,10,BigDecimal.TEN,LocalDate.of(2026,11,1))))
            .isInstanceOf(ResponseStatusException.class).hasMessageContaining("404");
        assertThat(db.queryForObject("SELECT count(*) FROM public.training_programs WHERE id=?",Integer.class,id))
            .isEqualTo(1);

        db.update("UPDATE public.adherents SET blocked=TRUE WHERE id=1");
        assertThat(service.context("1@example.test").members()).isEmpty();
        assertThat(service.programs("1@example.test")).isEmpty();
        assertThatThrownBy(() -> service.create("1@example.test",program(2)))
            .isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
    }
}
