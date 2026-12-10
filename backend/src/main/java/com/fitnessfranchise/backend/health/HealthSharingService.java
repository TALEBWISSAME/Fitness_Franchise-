package com.fitnessfranchise.backend.health;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import com.fitnessfranchise.backend.nutrition.NutritionService;
import com.fitnessfranchise.backend.nutrition.MealController.Metric;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static com.fitnessfranchise.backend.health.MedicalRecordController.*;

@Service
@Transactional
public class HealthSharingService {
    private static final Set<String> MEASURES=Set.of("heightCm","weightKg");
    private static final List<String> METRICS=List.of("calories","protein","carbs","fat");
    private static final Set<String> NUTRITION=Set.of("calories","protein","carbs","fat","goals","history");
    private final AccountStore accounts;
    private final JdbcTemplate db;
    private final MedicalRecordService medical;
    private final NutritionService nutrition;
    public HealthSharingService(AccountStore accounts,JdbcTemplate db,MedicalRecordService medical,NutritionService nutrition) {
        this.accounts=accounts;this.db=db;this.medical=medical;this.nutrition=nutrition;
    }
    private AccountStore.Account account(String email,Role role) {
        var a=accounts.findByEmail(email).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if(a.role()!=role) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return a;
    }
    private boolean table(String name) { return Boolean.TRUE.equals(db.queryForObject("SELECT to_regclass(?) IS NOT NULL",Boolean.class,"public."+name)); }
    public boolean available() {
        if(!table("coach_assignments")||!table("health_measurement_shares")||!table("health_item_shares")||!table("health_nutrition_shares"))return false;
        return Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid=to_regclass('public.coach_assignments')
             AND tgname='health_assignment_revocation' AND tgenabled IN ('O','A')
             AND tgfoid=to_regprocedure('public.revoke_health_shares_on_assignment_change()'))
            """,Boolean.class));
    }
    private Coach assigned(long member,boolean write) {
        if(!table("coach_assignments"))return null;
        var list=db.query("SELECT c.id,c.display_name FROM public.coach_assignments cm JOIN public.adherents c ON c.id=cm.coach_id JOIN public.adherents m ON m.id=cm.member_id WHERE cm.member_id=? AND c.role='COACH' AND NOT c.blocked AND m.role='MEMBER' AND NOT m.blocked FOR "+(write?"UPDATE":"SHARE")+" OF cm",
            (r,n)->new Coach(r.getLong(1),r.getString(2)),member);
        return list.isEmpty()?null:list.getFirst();
    }
    public State state(String email) { var a=account(email,Role.MEMBER);return state(a.id(),assigned(a.id(),false)); }
    private State state(long owner,Coach coach) {
        boolean enabled=available();
        if(!enabled||coach==null)return new State(enabled,coach,Set.of(),Set.of(),Set.of());
        return new State(true,coach,new HashSet<>(db.queryForList("SELECT field FROM public.health_measurement_shares WHERE adherent_id=? AND coach_id=?",String.class,owner,coach.id())),
            new HashSet<>(db.queryForList("SELECT s.item_id FROM public.health_item_shares s JOIN public.health_items i ON i.id=s.item_id WHERE i.adherent_id=? AND s.coach_id=?",Long.class,owner,coach.id())),
            new HashSet<>(db.queryForList("SELECT field FROM public.health_nutrition_shares WHERE adherent_id=? AND coach_id=?",String.class,owner,coach.id())));
    }
    public State choose(String email,String kind,String key,HealthSharingController.Choice choice) {
        var a=account(email,Role.MEMBER);var coach=assigned(a.id(),true);
        if(!available())throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Partage indisponible");
        if(coach==null||coach.id()!=choice.expectedCoachId())throw new ResponseStatusException(HttpStatus.CONFLICT,"Rattachement modifié : rechargez les autorisations");
        if(kind.equals("measurement")) {
            if(!MEASURES.contains(key))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            var record=medical.get(email);
            if(choice.shared() && (key.equals("heightCm")?record.heightCm():record.weightKg())==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mesure non renseignée");
            db.update("DELETE FROM public.health_measurement_shares WHERE adherent_id=? AND coach_id=? AND field=?",a.id(),coach.id(),key);
            if(choice.shared())db.update("INSERT INTO public.health_measurement_shares(adherent_id,coach_id,field) VALUES (?,?,?)",a.id(),coach.id(),key);
        } else if(kind.equals("item")) {
            long id;
            try{id=Long.parseLong(key);}catch(NumberFormatException e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST);}
            if(db.queryForObject("SELECT count(*) FROM public.health_items WHERE id=? AND adherent_id=?",Integer.class,id,a.id())==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            db.update("DELETE FROM public.health_item_shares WHERE item_id=? AND coach_id=?",id,coach.id());
            if(choice.shared())db.update("INSERT INTO public.health_item_shares(item_id,coach_id) VALUES (?,?)",id,coach.id());
        } else if(kind.equals("nutrition")) {
            if(!NUTRITION.contains(key))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            db.update("DELETE FROM public.health_nutrition_shares WHERE adherent_id=? AND coach_id=? AND field=?",a.id(),coach.id(),key);
            if(choice.shared())db.update("INSERT INTO public.health_nutrition_shares(adherent_id,coach_id,field) VALUES (?,?,?)",a.id(),coach.id(),key);
        } else throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return state(a.id(),coach);
    }
    public State revoke(String email) {
        var a=account(email,Role.MEMBER);var coach=assigned(a.id(),true);
        if(table("health_measurement_shares"))db.update("DELETE FROM public.health_measurement_shares WHERE adherent_id=?",a.id());
        if(table("health_item_shares"))db.update("DELETE FROM public.health_item_shares s USING public.health_items i WHERE s.item_id=i.id AND i.adherent_id=?",a.id());
        if(table("health_nutrition_shares"))db.update("DELETE FROM public.health_nutrition_shares WHERE adherent_id=?",a.id());
        return state(a.id(),coach);
    }
    public List<Coach> members(String email) {
        var a=account(email,Role.COACH);
        if(!table("coach_assignments"))return List.of();
        return db.query("SELECT m.id,m.display_name FROM public.coach_assignments cm JOIN public.adherents m ON m.id=cm.member_id WHERE cm.coach_id=? AND m.role='MEMBER' AND NOT m.blocked ORDER BY m.id",(r,n)->new Coach(r.getLong(1),r.getString(2)),a.id());
    }
    public SharedRecord read(String email,long memberId) {
        var a=account(email,Role.COACH);
        if(!available())throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Partage indisponible");
        var coach=assigned(memberId,false);
        if(coach==null||coach.id()!=a.id())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var owner=db.query("SELECT email FROM public.adherents WHERE id=? AND role='MEMBER' AND NOT blocked",(r,n)->r.getString(1),memberId);
        if(owner.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var consent=state(memberId,coach);
        var measurements=new LinkedHashMap<String,BigDecimal>();
        db.query("SELECT height_cm,weight_kg FROM public.health_records WHERE adherent_id=?",(org.springframework.jdbc.core.RowCallbackHandler)r->{
            if(consent.measurements().contains("heightCm"))measurements.put("heightCm",r.getBigDecimal(1));
            if(consent.measurements().contains("weightKg"))measurements.put("weightKg",r.getBigDecimal(2));
        },memberId);
        BigDecimal bmi=null;
        if(measurements.get("heightCm")!=null && measurements.get("weightKg")!=null) {
            var metres=measurements.get("heightCm").movePointLeft(2);
            bmi=measurements.get("weightKg").divide(metres.multiply(metres),MathContext.DECIMAL128);
        }
        var items=db.query("SELECT i.id,i.category,i.description FROM public.health_items i JOIN public.health_item_shares s ON s.item_id=i.id WHERE i.adherent_id=? AND s.coach_id=? ORDER BY i.id",(r,n)->new Item(r.getLong(1),Category.valueOf(r.getString(2)),r.getString(3)),memberId,a.id());
        var days=new ArrayList<SharedDay>();var goals=new LinkedHashMap<String,BigDecimal>();
        if(consent.nutrition().stream().anyMatch(METRICS::contains)) {
            LocalDate today=LocalDate.now(ZoneId.of("Europe/Paris"));
            var history=nutrition.history(owner.getFirst(),today);
            for(var day:history.days())if(consent.nutrition().contains("history")||day.date().equals(today)) {
                var totals=new LinkedHashMap<String,Metric>();
                for(String metric:METRICS)if(consent.nutrition().contains(metric))totals.put(metric,day.totals().get(metric));
                days.add(new SharedDay(day.date(),totals));
            }
            if(consent.nutrition().contains("goals")) {
                var g=nutrition.goals(owner.getFirst());
                var values=Arrays.asList(g.calories(),g.protein(),g.carbs(),g.fat());
                for(int i=0;i<METRICS.size();i++)if(consent.nutrition().contains(METRICS.get(i)))goals.put(METRICS.get(i),values.get(i));
            }
        }
        return new SharedRecord(memberId,measurements,bmi,items,days,goals,consent.nutrition().contains("history"));
    }
    public record Coach(long id,String displayName) {}
    public record State(boolean available,Coach coach,Set<String> measurements,Set<Long> items,Set<String> nutrition) {}
    public record SharedDay(LocalDate date,Map<String,Metric> totals) {}
    public record SharedRecord(long memberId,Map<String,BigDecimal> measurements,BigDecimal bmi,List<Item> items,List<SharedDay> nutrition,Map<String,BigDecimal> goals,boolean historyAuthorized) {}
}
