package com.fitnessfranchise.backend.training;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.badges.WorkoutSessionService;
import com.fitnessfranchise.backend.auth.RegistrationRequest;
import com.fitnessfranchise.backend.auth.Role;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import static com.fitnessfranchise.backend.training.TrainingModels.*;

@Service
@Transactional
public class TrainingService {
    private final AccountStore accounts;
    private final TrainingRepository training;
    private final WorkoutSessionService sessions;
    @org.springframework.beans.factory.annotation.Autowired
    public TrainingService(AccountStore accounts,TrainingRepository training,WorkoutSessionService sessions) { this.accounts=accounts; this.training=training; this.sessions=sessions; }
    public TrainingService(AccountStore accounts,TrainingRepository training) { this(accounts,training,null); }
    private AccountStore.Account account(String email) {
        return accounts.findByEmail(RegistrationRequest.normalizeEmail(email))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
    private void requireRole(AccountStore.Account a,Role role) {
        if (a.role()!=role) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }
    @Transactional(readOnly=true)
    public Context context(String email) {
        var a=account(email);
        return new Context(a.role(),a.role()==Role.COACH ? training.members(a.id()) : List.of());
    }
    @Transactional(readOnly=true)
    public List<Program> programs(String email) {
        var a=account(email);
        if (a.role()!=Role.MEMBER && a.role()!=Role.COACH) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return training.programs(a.id(),a.role()==Role.COACH);
    }
    public long create(String email,ProgramRequest request) {
        var a=account(email); requireRole(a,Role.COACH);
        if (!training.assigned(a.id(),request.memberId())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return training.create(a.id(),request);
    }
    public void saveResult(String email,long exercise,ResultRequest request) {
        var a=account(email); requireRole(a,Role.MEMBER);
        if (!training.ownsExercise(a.id(),exercise)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (request.performedDate().isAfter(LocalDate.now(ZoneId.of("Europe/Paris")))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var before=sessions==null?null:sessions.beforeResultChange(a.id(),exercise);
        training.saveResult(exercise,request);
        if(sessions!=null)sessions.afterResultChange(exercise,before);
    }
}
