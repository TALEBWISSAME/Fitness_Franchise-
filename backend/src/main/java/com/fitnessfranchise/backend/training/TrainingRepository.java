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
            SELECT m.id,m.display_name
            FROM public.coach_assignments ca
            JOIN public.adherents m ON m.id=ca.member_id
            JOIN public.adherents c ON c.id=ca.coach_id
            WHERE ca.coach_id=? AND c.role='COACH' AND NOT c.blocked
              AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id=c.id)
              AND m.role='MEMBER' AND NOT m.blocked
            ORDER BY m.display_name,m.id
            """, (r,n) -> new Member(r.getLong("id"),r.getString("display_name")), coach);
    }
    public boolean assigned(long coach, long member) {
        return !db.query("""
            SELECT ca.member_id
            FROM public.coach_assignments ca
            JOIN public.adherents c ON c.id=ca.coach_id
            JOIN public.adherents m ON m.id=ca.member_id
            WHERE ca.coach_id=? AND ca.member_id=? AND c.role='COACH' AND NOT c.blocked
              AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id=c.id)
              AND m.role='MEMBER' AND NOT m.blocked
            FOR UPDATE OF ca
            """, (r,n) -> r.getLong(1), coach, member).isEmpty();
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
        String filter = coach ? """
            p.coach_id=? AND EXISTS(
                SELECT 1
                FROM public.coach_assignments ca
                JOIN public.adherents c ON c.id=ca.coach_id
                JOIN public.adherents m ON m.id=ca.member_id
                WHERE ca.coach_id=p.coach_id AND ca.member_id=p.member_id
                  AND c.role='COACH' AND NOT c.blocked
                  AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id=c.id)
                  AND m.role='MEMBER' AND NOT m.blocked
            )
            """ : "p.member_id=?";
        return db.query("SELECT p.*,a.display_name FROM public.training_programs p JOIN public.adherents a ON a.id=p.member_id AND a.role='MEMBER' AND NOT a.blocked WHERE " + filter + " ORDER BY p.scheduled_date DESC,p.id DESC",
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
            JOIN public.adherents a ON a.id=p.member_id
            WHERE e.id=? AND p.member_id=? AND a.role='MEMBER' AND NOT a.blocked)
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
