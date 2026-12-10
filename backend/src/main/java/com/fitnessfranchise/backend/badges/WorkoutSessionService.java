package com.fitnessfranchise.backend.badges;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class WorkoutSessionService {
    private static final ZoneId PARIS=ZoneId.of("Europe/Paris");
    private final JdbcTemplate db;
    private final AccountStore accounts;
    private final CompletedSessionCounter counter;
    private final BadgeService badges;
    public WorkoutSessionService(JdbcTemplate db,AccountStore accounts,CompletedSessionCounter counter,BadgeService badges){this.db=db;this.accounts=accounts;this.counter=counter;this.badges=badges;}
    private long owner(String email){var a=accounts.findByEmail(email).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));if(a.role()!=Role.MEMBER)throw new ResponseStatusException(HttpStatus.FORBIDDEN);return a.id();}
    private void requireAvailable(){if(!counter.available())throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Le suivi des séances n’est pas encore activé");}
    private void lock(long owner){db.query("SELECT id FROM public.adherents WHERE id=? FOR UPDATE",(r,n)->r.getLong(1),owner);}
    public record Session(long id,String status,LocalDate performedDate,OffsetDateTime completedAt,List<Long> activityIds,List<Long> programIds) {}
    public record Result(BadgeService.View before,BadgeService.View after,List<Session> sessions) {}
    public List<Session> list(String email){long owner=owner(email);requireAvailable();return records(owner);}
    private List<Session> records(long owner){return db.query("SELECT id,status,performed_date,completed_at FROM public.badge_sessions WHERE adherent_id=? ORDER BY id DESC",(r,n)->{long id=r.getLong(1);return new Session(id,r.getString(2),r.getObject(3,LocalDate.class),r.getObject(4,OffsetDateTime.class),db.queryForList("SELECT activity_id FROM public.badge_session_activities WHERE session_id=? ORDER BY activity_id",Long.class,id),db.queryForList("SELECT program_id FROM public.badge_session_programs WHERE session_id=? ORDER BY program_id",Long.class,id));},owner);}
    public Result complete(String email,WorkoutSessionController.Completion request){
        long owner=owner(email);requireAvailable();lock(owner);
        var before=badges.list(email);
        var ids=request.activityIds()==null?List.<Long>of():request.activityIds();
        if((ids.isEmpty()&&request.programId()==null)||new HashSet<>(ids).size()!=ids.size())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Sélectionnez les sources réelles de la séance");
        LocalDate date=null;
        var existing=new HashSet<Long>();
        for(long id:ids){
            var rows=db.query("SELECT date,duration_minutes FROM public.activities WHERE id=? AND adherent_id=? FOR SHARE",(r,n)->Map.entry(r.getObject(1,LocalDateTime.class),r.getInt(2)),id,owner);
            if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            var activity=rows.getFirst();
            if(activity.getValue()<=0||activity.getKey().atZone(PARIS).toInstant().isAfter(Instant.now()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Une activité future ne peut pas être terminée");
            date=matchingDate(date,activity.getKey().toLocalDate());
            existing.addAll(db.queryForList("SELECT session_id FROM public.badge_session_activities WHERE activity_id=?",Long.class,id));
        }
        if(request.programId()!=null){
            var programs=db.queryForList("SELECT id FROM public.training_programs WHERE id=? AND member_id=? FOR SHARE",Long.class,request.programId(),owner);
            if(programs.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            var results=db.query("SELECT r.completed,r.performed_date FROM public.training_exercises e LEFT JOIN public.training_results r ON r.exercise_id=e.id WHERE e.program_id=? ORDER BY e.id",(r,n)->new ExerciseResult(Boolean.TRUE.equals(r.getObject(1)),r.getObject(2,LocalDate.class)),request.programId());
            if(results.isEmpty()||results.stream().anyMatch(r->!r.completed()||r.date()==null))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Tous les exercices doivent être renseignés et terminés avant confirmation");
            for(var result:results)date=matchingDate(date,result.date());
            existing.addAll(db.queryForList("SELECT session_id FROM public.badge_session_programs WHERE program_id=?",Long.class,request.programId()));
        }
        if(existing.size()>1)throw new ResponseStatusException(HttpStatus.CONFLICT,"Ces sources appartiennent déjà à des séances différentes");
        long session;
        if(existing.isEmpty())session=db.queryForObject("INSERT INTO public.badge_sessions(adherent_id,status,performed_date,completed_at) VALUES (?,'COMPLETED',?,CURRENT_TIMESTAMP) RETURNING id",Long.class,owner,date);
        else{
            session=existing.iterator().next();
            var own=db.queryForList("SELECT id FROM public.badge_sessions WHERE id=? AND adherent_id=?",Long.class,session,owner);if(own.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            // Never reactivate a whole session using only a subset of its original sources.
            var fullActivities=db.queryForList("SELECT activity_id FROM public.badge_session_activities WHERE session_id=?",Long.class,session);
            var fullPrograms=db.queryForList("SELECT program_id FROM public.badge_session_programs WHERE session_id=?",Long.class,session);
            if(!ids.containsAll(fullActivities)||fullPrograms.stream().anyMatch(p->!p.equals(request.programId())))throw new ResponseStatusException(HttpStatus.CONFLICT,"Reconfirmez toutes les sources de la séance");
            db.update("UPDATE public.badge_sessions SET completed_at=CASE WHEN status='COMPLETED' THEN completed_at ELSE CURRENT_TIMESTAMP END,status='COMPLETED',performed_date=? WHERE id=?",date,session);
        }
        for(long id:ids)db.update("INSERT INTO public.badge_session_activities(activity_id,session_id) VALUES (?,?) ON CONFLICT(activity_id) DO NOTHING",id,session);
        if(request.programId()!=null)db.update("INSERT INTO public.badge_session_programs(program_id,session_id) VALUES (?,?) ON CONFLICT(program_id) DO NOTHING",request.programId(),session);
        var after=badges.sync(email);return new Result(before,after,records(owner));
    }
    private record ExerciseResult(boolean completed,LocalDate date) {}
    private LocalDate matchingDate(LocalDate previous,LocalDate next){if(next.isAfter(LocalDate.now(PARIS))||previous!=null&&!previous.equals(next))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Les sources d’une séance doivent correspondre à la même date effective, passée ou courante");return next;}
    public Result change(String email,long id,WorkoutSessionController.State status){long owner=owner(email);requireAvailable();lock(owner);var before=badges.list(email);if(db.update("UPDATE public.badge_sessions SET status=?,completed_at=NULL WHERE id=? AND adherent_id=?",status.name(),id,owner)==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);return new Result(before,badges.sync(email),records(owner));}
    public record BeforeResult(boolean coordinated,String json) {}
    public BeforeResult beforeResultChange(long owner,long exercise){
        if(!counter.tablesPresent())return new BeforeResult(false,null);
        lock(owner);return new BeforeResult(true,resultJson(exercise));
    }
    private String resultJson(long exercise){var rows=db.queryForList("SELECT to_jsonb(r)::text FROM public.training_results r WHERE exercise_id=?",String.class,exercise);return rows.isEmpty()?null:rows.getFirst();}
    public void afterResultChange(long exercise,BeforeResult previous){
        if(!previous.coordinated()||Objects.equals(previous.json(),resultJson(exercise)))return;
        db.update("UPDATE public.badge_sessions s SET status='NEEDS_CONFIRMATION',completed_at=NULL FROM public.badge_session_programs sp, public.training_exercises e WHERE sp.session_id=s.id AND sp.program_id=e.program_id AND e.id=? AND s.status='COMPLETED'",exercise);
    }
}
