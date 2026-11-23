package com.fitnessfranchise.backend.training;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import static com.fitnessfranchise.backend.training.TrainingModels.*;

@Repository
public class TrainingRepository {
    private final JdbcTemplate db;
    public TrainingRepository(JdbcTemplate db) { this.db = db; }

    public List<Member> members(long coach) {
        return db.query("""
            SELECT a.id,a.display_name FROM public.adherents a JOIN public.coach_members cm ON cm.member_id=a.id
            WHERE cm.coach_id=? AND a.role='MEMBER' ORDER BY a.display_name,a.id
            """, (r,n) -> new Member(r.getLong("id"),r.getString("display_name")), coach);
    }
    public boolean assigned(long coach, long member) {
        return Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM public.coach_members cm JOIN public.adherents a ON a.id=cm.member_id
            WHERE cm.coach_id=? AND cm.member_id=? AND a.role='MEMBER')
            """, Boolean.class, coach, member));
    }
    public long create(long coach, ProgramRequest request) {
        long id = db.queryForObject("""
            INSERT INTO public.training_programs(coach_id,member_id,title,scheduled_date,notes)
            VALUES (?,?,?,?,?) RETURNING id
            """, Long.class, coach,request.memberId(),request.title().trim(),request.scheduledDate(),request.notes()==null ? "" : request.notes().trim());
        int position=0;
        for (var e:request.exercises()) db.update("""
            INSERT INTO public.training_exercises(program_id,position,name,sets,repetitions,weight_kg) VALUES (?,?,?,?,?,?)
            """, id,position++,e.name().trim(),e.sets(),e.repetitions(),e.weightKg());
        return id;
    }
    public List<Program> programs(long account, boolean coach) {
        String filter = coach ? "p.coach_id=? AND EXISTS(SELECT 1 FROM public.coach_members cm WHERE cm.coach_id=p.coach_id AND cm.member_id=p.member_id)" : "p.member_id=?";
        return db.query("SELECT p.*,a.display_name FROM public.training_programs p JOIN public.adherents a ON a.id=p.member_id WHERE " + filter + " ORDER BY p.scheduled_date DESC,p.id DESC",
            (r,n) -> new Program(r.getLong("id"),r.getLong("member_id"),r.getString("display_name"),r.getString("title"),
                r.getObject("scheduled_date",LocalDate.class),r.getString("notes"),exercises(r.getLong("id"))),account);
    }
    private List<Exercise> exercises(long program) {
        return db.query("""
            SELECT e.*,r.completed,r.sets actual_sets,r.repetitions actual_repetitions,r.weight_kg actual_weight,r.performed_date
            FROM public.training_exercises e LEFT JOIN public.training_results r ON r.exercise_id=e.id
            WHERE e.program_id=? ORDER BY e.position
            """, (r,n) -> new Exercise(r.getLong("id"),r.getString("name"),r.getInt("sets"),r.getInt("repetitions"),r.getBigDecimal("weight_kg"),
                r.getObject("completed")==null ? null : new ResultRequest(r.getBoolean("completed"),r.getInt("actual_sets"),r.getInt("actual_repetitions"),
                    r.getBigDecimal("actual_weight"),r.getObject("performed_date",LocalDate.class))),program);
    }
    public boolean ownsExercise(long member,long exercise) {
        return Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM public.training_exercises e JOIN public.training_programs p ON p.id=e.program_id
            WHERE e.id=? AND p.member_id=?)
            """, Boolean.class,exercise,member));
    }
    public void saveResult(long exercise,ResultRequest r) {
        db.update("""
            INSERT INTO public.training_results(exercise_id,completed,sets,repetitions,weight_kg,performed_date) VALUES (?,?,?,?,?,?)
            ON CONFLICT(exercise_id) DO UPDATE SET completed=EXCLUDED.completed,sets=EXCLUDED.sets,
            repetitions=EXCLUDED.repetitions,weight_kg=EXCLUDED.weight_kg,performed_date=EXCLUDED.performed_date
            """, exercise,r.completed(),r.sets(),r.repetitions(),r.weightKg(),r.performedDate());
    }
}
