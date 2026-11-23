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
@EnabledIfEnvironmentVariable(named="TRAINING_TEST_DB_URL",matches="jdbc:postgresql://(?:localhost|127\\.0\\.0\\.1):[0-9]+/fitness_franchise_training_test")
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
        // Minimal account fixture: the application uses the existing Sprint 2 account schema.
        jdbc.execute("CREATE TABLE IF NOT EXISTS public.adherents(id BIGINT PRIMARY KEY,display_name VARCHAR(100) NOT NULL,role VARCHAR(20) NOT NULL)");
        // Send the complete PostgreSQL script: generic semicolon splitting would
        // incorrectly split the dollar-quoted block used for application grants.
        String migration=java.nio.file.Files.readString(java.nio.file.Path.of("../database/migrations/sprint3_training.sql"));
        try (var c=source.getConnection();var statement=c.createStatement()) {
            statement.execute(migration);
            statement.execute(migration); // Reapplying must preserve the schema.
        }
    }
    @BeforeEach void setup() throws Exception {
        connection=source.getConnection(); connection.setAutoCommit(false);
        db=new JdbcTemplate(new SingleConnectionDataSource(connection,true));
        db.update("INSERT INTO public.adherents VALUES (1,'Coach A','COACH'),(2,'Member A','MEMBER'),(3,'Member B','MEMBER'),(4,'Coach B','COACH')");
        db.update("INSERT INTO public.coach_members(member_id,coach_id) VALUES (2,1),(3,4)");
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
        db.update("UPDATE public.coach_members SET coach_id=4 WHERE member_id=2");
        assertThat(service.context("1@example.test").members()).isEmpty();
        assertThat(service.programs("1@example.test")).isEmpty();
        assertThat(service.programs("2@example.test")).extracting(Program::id).containsExactly(id);
        assertThatThrownBy(() -> service.create("1@example.test",program(2))).isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
    }
}
