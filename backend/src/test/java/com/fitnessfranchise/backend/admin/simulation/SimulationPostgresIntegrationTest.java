package com.fitnessfranchise.backend.admin.simulation;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import com.fitnessfranchise.backend.badges.BadgeService;
import com.fitnessfranchise.backend.badges.CompletedSessionCounter;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.function.Supplier;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.support.TransactionTemplate;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Destructive setup is guarded by an exact disposable-database URL.
 * Run only against an isolated local PostgreSQL database named fitness_simulator_test.
 */
@EnabledIfEnvironmentVariable(named="SIMULATION_TEST_DB_URL", matches="^jdbc:postgresql://localhost:55433/fitness_simulator_test$")
class SimulationPostgresIntegrationTest {
    private static final String[] TABLES = {"badge_session_activities", "badge_session_programs", "badge_sessions",
        "training_results", "training_exercises", "training_programs", "sport_badges"};

    @Test void cleanupPrivilegesAndTwoCompleteCyclesPreserveBaselineData() throws Exception {
        String url=System.getenv("SIMULATION_TEST_DB_URL");
        DriverManagerDataSource ownerSource=dataSource(url,"postgres");
        JdbcTemplate owner=new JdbcTemplate(ownerSource);
        assertEquals("fitness_simulator_test",owner.queryForObject("SELECT current_database()",String.class),
            "Refusing to alter any database except the disposable simulator test database.");

        owner.execute("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='fitness_app') THEN CREATE ROLE fitness_app LOGIN; END IF; END $$");
        owner.execute("DROP SCHEMA public CASCADE");
        owner.execute("CREATE SCHEMA public");
        owner.execute("GRANT ALL ON SCHEMA public TO postgres");
        owner.execute("GRANT USAGE ON SCHEMA public TO fitness_app");
        execute(ownerSource, fixtureDdl());
        applyFile(ownerSource, Path.of("..","database","migrations","add_global_time_simulator.sql"));
        owner.execute("GRANT SELECT,UPDATE ON public.adherents TO fitness_app");
        owner.execute("GRANT SELECT ON public.coach_assignments,public.equipments,public.food_catalog,public.health_records,public.health_items,public.health_measurement_shares TO fitness_app");
        owner.execute("GRANT SELECT,INSERT,UPDATE ON public.training_programs,public.training_exercises,public.training_results TO fitness_app");
        owner.execute("GRANT SELECT,INSERT,UPDATE,DELETE ON public.activities,public.activity_stats,public.meals TO fitness_app");
        owner.execute("GRANT SELECT,INSERT,UPDATE ON public.badge_sessions TO fitness_app");
        owner.execute("GRANT SELECT,INSERT ON public.badge_session_activities,public.badge_session_programs,public.sport_badges TO fitness_app");
        owner.execute("GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO fitness_app");

        Map<String,Long> adam=insertMember(owner,"adam@fitness.example","Adam Martin");
        Map<String,Long> sarah=insertMember(owner,"sarah@fitness.example","Sarah Laurent");
        long coach=owner.queryForObject("INSERT INTO public.adherents(email,display_name,password_hash,role) VALUES ('coach@fitness.example','Coach Test','unused','COACH') RETURNING id",Long.class);
        for(long member: new long[]{adam.get("id"),sarah.get("id")}) owner.update("INSERT INTO public.coach_assignments(member_id,coach_id) VALUES (?,?)",member,coach);
        long equipment=owner.queryForObject("INSERT INTO public.equipments(type,status) VALUES ('TREADMILL','AVAILABLE') RETURNING id",Long.class);
        owner.update("INSERT INTO public.food_catalog(name,calories,protein,carbs,fat,source,source_url) VALUES ('Test oats',380,13,68,7,'test','')");
        seedNormalMemberData(owner,adam.get("id"),coach,equipment,"Adam");
        seedNormalMemberData(owner,sarah.get("id"),coach,equipment,"Sarah");
        seedMedicalData(owner,adam.get("id"),sarah.get("id"),coach);

        DataSource appSource=dataSource(url,"fitness_app");
        JdbcTemplate appDb=new JdbcTemplate(appSource);
        assertFalse(hasDelete(appDb,"badge_session_activities"));
        SimulationService service=service(appDb,adam.get("id"),sarah.get("id"));
        TransactionTemplate tx=new TransactionTemplate(new DataSourceTransactionManager(appSource));
        Map<String,Object> before=baseline(appDb);

        var permissionFailure=assertThrows(org.springframework.dao.DataAccessException.class,
            ()->call(tx,()->service.reset("REINITIALISER")));
        assertEquals("42501",sqlState(permissionFailure),"Expected PostgreSQL insufficient_privilege before the migration.");
        assertEquals(before,baseline(appDb),"The failed transaction must leave all baseline data and state untouched.");

        applyFile(ownerSource,Path.of("..","database","migrations","add_simulator_cleanup_permissions.sql"));
        for(String table:TABLES) assertTrue(hasDelete(appDb,table),"DELETE grant missing for "+table);
        Map<String,Object> initialReset=call(tx,()->service.reset("REINITIALISER"));
        assertEquals("IDLE",initialReset.get("status"));
        assertZeroStats(initialReset);
        assertEquals(before,baseline(appDb));

        Map<String,Object> first=completeScenario(service,tx,false);
        assertEquals("COMPLETE",first.get("status"));
        assertTrue(number(first,"sessions")>0);
        assertTrue(number(first,"meals")>0);
        assertTrue(number(first,"badges")>0);
        assertTrue(number(first,"equipmentUses")>0);
        assertTrue(appDb.queryForObject("SELECT count(*) FROM public.simulation_records",Long.class)>0);

        Map<String,Object> relaunch=call(tx,()->service.start(true));
        assertEquals("RUNNING",relaunch.get("status"),"A confirmed relaunch must atomically clean and start.");
        assertEquals(0L,appDb.queryForObject("SELECT count(*) FROM public.simulation_records",Long.class),
            "The old ledger must be cleared before new simulated rows appear.");
        assertEquals("PAUSED",call(tx,service::pause).get("status"));
        assertEquals("RUNNING",call(tx,service::resume).get("status"));
        assertEquals("STOPPED",call(tx,service::stop).get("status"));
        assertEquals("IDLE",call(tx,()->service.reset("REINITIALISER")).get("status"));
        assertEquals(before,baseline(appDb));

        Map<String,Object> second=completeScenario(service,tx,false);
        assertEquals("COMPLETE",second.get("status"));
        assertTrue(number(second,"sessions")>0);
        assertTrue(number(second,"meals")>0);
        assertTrue(number(second,"badges")>0);
        assertTrue(number(second,"equipmentUses")>0);
        Map<String,Object> finalReset=call(tx,()->service.reset("REINITIALISER"));
        assertEquals("IDLE",finalReset.get("status"));
        assertZeroStats(finalReset);
        assertEquals(before,baseline(appDb),"Final reset must preserve accounts, assignments, health and all normal module data.");
    }

    private static Map<String,Object> completeScenario(SimulationService service,TransactionTemplate tx,boolean replay) {
        Map<String,Object> started=call(tx,()->service.start(replay));
        assertEquals("RUNNING",started.get("status"));
        assertEquals("PAUSED",call(tx,service::pause).get("status"));
        Map<String,Object> complete=call(tx,()->service.advance(30));
        assertEquals("COMPLETE",complete.get("status"));
        return complete;
    }

    private static SimulationService service(JdbcTemplate db,long adam,long sarah) {
        AccountStore accounts=new AccountStore() {
            @Override public Optional<Account> findByEmail(String email) {
                long id=email.equalsIgnoreCase("adam@fitness.example")?adam:sarah;
                String name=id==adam?"Adam Martin":"Sarah Laurent";
                return Optional.of(new Account(id,email,name,"unused",null,null,null,Role.MEMBER));
            }
            @Override public Account create(String email,String displayName,String hash){throw new UnsupportedOperationException();}
            @Override public Account updateProfile(String email,String city,String gender,String objective){throw new UnsupportedOperationException();}
        };
        CompletedSessionCounter counter=new CompletedSessionCounter(db,false);
        BadgeService badges=new BadgeService(accounts,db,counter);
        return new SimulationService(db,badges);
    }

    private static Map<String,Object> baseline(JdbcTemplate db) {
        Map<String,Object> result=new LinkedHashMap<>();
        for(String table: new String[]{"adherents","coach_assignments","training_programs","training_exercises","training_results","activities","activity_stats","badge_sessions","badge_session_activities","badge_session_programs","sport_badges","meals","health_records","health_items","health_measurement_shares"})
            result.put(table,db.queryForObject("SELECT count(*) FROM public."+table,Long.class));
        result.put("simulationState",db.queryForObject("SELECT status FROM public.simulation_state WHERE id=1",String.class));
        result.put("simulationEvents",db.queryForObject("SELECT count(*) FROM public.simulation_events",Long.class));
        result.put("simulationRecords",db.queryForObject("SELECT count(*) FROM public.simulation_records",Long.class));
        result.put("memberProfiles",db.queryForList("SELECT email,display_name,role,blocked,sport_objective FROM public.adherents ORDER BY email"));
        result.put("medicalData",db.queryForList("SELECT h.adherent_id,h.height_cm,h.weight_kg,i.category,i.description FROM public.health_records h JOIN public.health_items i USING(adherent_id) ORDER BY h.adherent_id,i.category"));
        return result;
    }

    private static void seedNormalMemberData(JdbcTemplate db,long member,long coach,long equipment,String label) {
        long program=db.queryForObject("INSERT INTO public.training_programs(coach_id,member_id,title,scheduled_date,notes) VALUES (?,?,?,CURRENT_DATE-7,'baseline') RETURNING id",Long.class,coach,member,"Normal "+label+" plan");
        long exercise=db.queryForObject("INSERT INTO public.training_exercises(program_id,position,name,sets,repetitions,weight_kg) VALUES (?,0,'Normal lift',3,10,20) RETURNING id",Long.class,program);
        db.update("INSERT INTO public.training_results(exercise_id,completed,sets,repetitions,weight_kg,performed_date) VALUES (?,true,3,10,20,CURRENT_DATE-7)",exercise);
        long activity=db.queryForObject("INSERT INTO public.activities(equipment_type,duration_minutes,distance_km,date,adherent_id,equipment_id) VALUES ('TREADMILL',25,1.5,CURRENT_TIMESTAMP-INTERVAL '1 day',?,?) RETURNING id",Long.class,member,equipment);
        db.update("INSERT INTO public.activity_stats(activity_id,elapsed_seconds,speed,distance_km) VALUES (?,1500,3.6,1.5)",activity);
        long session=db.queryForObject("INSERT INTO public.badge_sessions(adherent_id,status,performed_date,completed_at) VALUES (?,'COMPLETED',CURRENT_DATE-1,CURRENT_TIMESTAMP-INTERVAL '1 day') RETURNING id",Long.class,member);
        db.update("INSERT INTO public.badge_session_activities(activity_id,session_id) VALUES (?,?)",activity,session);
        db.update("INSERT INTO public.badge_session_programs(program_id,session_id) VALUES (?,?)",program,session);
        db.update("INSERT INTO public.sport_badges(adherent_id,badge_code,acquired_at) VALUES (?,'FIRST_WORKOUT',CURRENT_TIMESTAMP-INTERVAL '1 day')",member);
        db.update("INSERT INTO public.meals(adherent_id,name,meal_type,meal_date,portions,foods) VALUES (?,?,'LUNCH',CURRENT_DATE-1,1,'[]'::jsonb)",member,"Normal "+label+" meal");
    }

    private static void seedMedicalData(JdbcTemplate db,long adam,long sarah,long coach) {
        db.update("INSERT INTO public.health_records(adherent_id,height_cm,weight_kg) VALUES (?,180,80),(?,166,70)",adam,sarah);
        db.update("INSERT INTO public.health_items(adherent_id,category,description) VALUES (?,'ALLERGY','Fictive baseline allergy'),(?,'LIMITATION','Fictive baseline limitation')",adam,sarah);
        db.update("INSERT INTO public.health_measurement_shares(adherent_id,coach_id,field) VALUES (?,?,'WEIGHT'),(?,?,'HEIGHT')",adam,coach,sarah,coach);
    }

    private static Map<String,Long> insertMember(JdbcTemplate db,String email,String name) {
        long id=db.queryForObject("INSERT INTO public.adherents(email,display_name,password_hash,role,blocked,sport_objective) VALUES (?,?, 'unused','MEMBER',false,?) RETURNING id",Long.class,email,name,name.startsWith("Adam")?"MUSCLE_GAIN":"FITNESS");
        return Map.of("id",id);
    }

    private static long number(Map<String,Object> result,String key){
        @SuppressWarnings("unchecked") Map<String,Number> stats=(Map<String,Number>)result.get("stats");
        return stats.get(key).longValue();
    }
    private static void assertZeroStats(Map<String,Object> result){
        for(String key:new String[]{"sessions","meals","badges","equipmentUses"}) assertEquals(0,number(result,key),"Expected reset indicator "+key+" to return to zero.");
    }
    private static boolean hasDelete(JdbcTemplate db,String table){return Boolean.TRUE.equals(db.queryForObject("SELECT has_table_privilege('fitness_app',?,'DELETE')",Boolean.class,"public."+table));}
    private static <T>T call(TransactionTemplate tx,Supplier<T> call){return tx.execute(status->call.get());}
    private static String sqlState(Throwable error){for(Throwable t=error;t!=null;t=t.getCause())if(t instanceof java.sql.SQLException sql)return sql.getSQLState();return null;}
    private static DriverManagerDataSource dataSource(String url,String user){
        String configured=System.getenv(user.equals("postgres")?"SIMULATION_TEST_DB_OWNER_PASSWORD":"SIMULATION_TEST_DB_APP_PASSWORD");
        return new DriverManagerDataSource(url,user,configured==null?"":configured);
    }
    private static void applyFile(DataSource source,Path path)throws IOException{
        String sql=Files.readString(path);
        if(path.getFileName().toString().equals("add_simulator_cleanup_permissions.sql")) {
            String tag="DO $simulator_cleanup_grants$";
            int start=sql.indexOf(tag),end=sql.indexOf("$simulator_cleanup_grants$;",start)+"$simulator_cleanup_grants$;".length();
            if(start<0||end<0) throw new IllegalStateException("Cleanup grants block was not found in migration.");
            new JdbcTemplate(source).execute(sql.substring(start,end));
            return;
        }
        new ResourceDatabasePopulator(new ByteArrayResource(sql.getBytes(java.nio.charset.StandardCharsets.UTF_8),path.toString())).execute(source);
    }
    private static void execute(DataSource source,String sql){new ResourceDatabasePopulator(new ByteArrayResource(sql.getBytes(java.nio.charset.StandardCharsets.UTF_8))).execute(source);}

    private static String fixtureDdl(){return """
        CREATE TABLE public.adherents(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,email VARCHAR(255) UNIQUE NOT NULL,display_name VARCHAR(100) NOT NULL,password_hash VARCHAR(255) NOT NULL,role VARCHAR(20) NOT NULL,blocked BOOLEAN NOT NULL DEFAULT false,sport_objective VARCHAR(64),city VARCHAR(100),gender VARCHAR(32),access_version BIGINT NOT NULL DEFAULT 0);
        CREATE TABLE public.coach_assignments(member_id BIGINT NOT NULL REFERENCES public.adherents(id),coach_id BIGINT NOT NULL REFERENCES public.adherents(id),PRIMARY KEY(member_id,coach_id));
        CREATE TABLE public.equipments(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,type VARCHAR(50) NOT NULL,status VARCHAR(24) NOT NULL);
        CREATE TABLE public.food_catalog(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,name VARCHAR(120) NOT NULL,calories NUMERIC NOT NULL,protein NUMERIC NOT NULL,carbs NUMERIC NOT NULL,fat NUMERIC NOT NULL,source VARCHAR(40) NOT NULL,source_url TEXT NOT NULL DEFAULT '');
        CREATE TABLE public.training_programs(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,coach_id BIGINT NOT NULL REFERENCES public.adherents(id),member_id BIGINT NOT NULL REFERENCES public.adherents(id),title VARCHAR(120) NOT NULL,scheduled_date DATE NOT NULL,notes VARCHAR(1000) NOT NULL DEFAULT '');
        CREATE TABLE public.training_exercises(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,program_id BIGINT NOT NULL REFERENCES public.training_programs(id),position INTEGER NOT NULL,name VARCHAR(120) NOT NULL,sets INTEGER NOT NULL,repetitions INTEGER NOT NULL,weight_kg NUMERIC NOT NULL,UNIQUE(program_id,position));
        CREATE TABLE public.training_results(exercise_id BIGINT PRIMARY KEY REFERENCES public.training_exercises(id),completed BOOLEAN NOT NULL,sets INTEGER NOT NULL,repetitions INTEGER NOT NULL,weight_kg NUMERIC NOT NULL,performed_date DATE NOT NULL);
        CREATE TABLE public.activities(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,equipment_type VARCHAR(50) NOT NULL,duration_minutes INTEGER NOT NULL,distance_km DOUBLE PRECISION NOT NULL,date TIMESTAMP WITHOUT TIME ZONE NOT NULL,adherent_id BIGINT REFERENCES public.adherents(id),equipment_id BIGINT REFERENCES public.equipments(id));
        CREATE TABLE public.activity_stats(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,activity_id BIGINT NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,elapsed_seconds INTEGER NOT NULL,speed DOUBLE PRECISION NOT NULL,distance_km DOUBLE PRECISION NOT NULL,UNIQUE(activity_id,elapsed_seconds));
        CREATE TABLE public.badge_sessions(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,status VARCHAR(24) NOT NULL CHECK(status IN('COMPLETED','CANCELLED','DELETED','NEEDS_CONFIRMATION')),performed_date DATE NOT NULL,completed_at TIMESTAMPTZ,CHECK((status='COMPLETED')=(completed_at IS NOT NULL)));
        CREATE TABLE public.badge_session_activities(activity_id BIGINT PRIMARY KEY REFERENCES public.activities(id) ON DELETE RESTRICT,session_id BIGINT NOT NULL REFERENCES public.badge_sessions(id) ON DELETE CASCADE);
        CREATE TABLE public.badge_session_programs(program_id BIGINT PRIMARY KEY REFERENCES public.training_programs(id) ON DELETE RESTRICT,session_id BIGINT NOT NULL REFERENCES public.badge_sessions(id) ON DELETE CASCADE);
        CREATE TABLE public.sport_badges(adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,badge_code VARCHAR(30) NOT NULL CHECK(badge_code IN('FIRST_WORKOUT','ON_TRACK','TEN_WORKOUTS')),acquired_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(adherent_id,badge_code));
        CREATE TABLE public.meals(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,name VARCHAR(120) NOT NULL,meal_type VARCHAR(20) NOT NULL,meal_date DATE NOT NULL,portions NUMERIC(4,2) NOT NULL DEFAULT 1,foods JSONB NOT NULL DEFAULT '[]');
        CREATE TABLE public.health_records(adherent_id BIGINT PRIMARY KEY REFERENCES public.adherents(id),height_cm NUMERIC,weight_kg NUMERIC);
        CREATE TABLE public.health_items(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,adherent_id BIGINT NOT NULL REFERENCES public.adherents(id),category VARCHAR(30) NOT NULL,description TEXT NOT NULL);
        CREATE TABLE public.health_measurement_shares(id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,adherent_id BIGINT NOT NULL REFERENCES public.adherents(id),coach_id BIGINT NOT NULL REFERENCES public.adherents(id),field VARCHAR(32) NOT NULL);
        """;}
}
