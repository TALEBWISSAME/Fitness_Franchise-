package com.fitnessfranchise.backend.nutrition;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static com.fitnessfranchise.backend.nutrition.MealController.*;
import static com.fitnessfranchise.backend.nutrition.NutritionController.*;

@Service
@Transactional(readOnly=true)
public class NutritionService {
    static final List<String> NUTRIENTS = List.of("calories", "protein", "carbs", "fat");
    static final Set<String> PUBLIC_RECIPES = Set.of("poulet-riz-courgette", "poulet-tomate", "riz-courgette", "omelette", "salade", "pates-tomate", "porridge", "pates-courgette", "salade-riz", "omelette-tomate", "bol-avoine", "poulet-pates", "pois-chiches-courgette", "pancakes-avoine", "tartines-avocat", "smoothie-bowl", "yaourt-granola", "salade-quinoa", "saumon-legumes", "soupe-lentilles", "energy-balls", "smoothie-banane", "fromage-blanc-fruits", "barre-avoine", "smoothie-fraise", "cafe-glace", "eau-citron-concombre", "tartines-banane", "wrap-poulet", "oeufs-avocat");
    private final AccountStore accounts;
    private final JdbcTemplate jdbc;
    private final MealService meals;
    public NutritionService(AccountStore accounts, JdbcTemplate jdbc, MealService meals) { this.accounts=accounts; this.jdbc=jdbc; this.meals=meals; }
    private long owner(String email) {
        if (email == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        var account = accounts.findByEmail(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (account.role() != Role.MEMBER) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return account.id();
    }
    public Goals goals(String email) {
        return jdbc.query("SELECT calories,protein,carbs,fat FROM nutrition_goals WHERE adherent_id=?",
            (rs,row)->new Goals(rs.getBigDecimal(1),rs.getBigDecimal(2),rs.getBigDecimal(3),rs.getBigDecimal(4)),owner(email))
            .stream().findFirst().orElse(new Goals(null,null,null,null));
    }
    @Transactional public Goals saveGoals(String email, Goals goals) {
        jdbc.update("INSERT INTO nutrition_goals(adherent_id,calories,protein,carbs,fat) VALUES (?,?,?,?,?) ON CONFLICT(adherent_id) DO UPDATE SET calories=EXCLUDED.calories,protein=EXCLUDED.protein,carbs=EXCLUDED.carbs,fat=EXCLUDED.fat",
            owner(email),goals.calories(),goals.protein(),goals.carbs(),goals.fat());
        return goals;
    }
    @Transactional public void deleteGoals(String email) { jdbc.update("DELETE FROM nutrition_goals WHERE adherent_id=?",owner(email)); }
    public List<String> favorites(String email) { return jdbc.query("SELECT recipe_id FROM nutrition_favorites WHERE adherent_id=? ORDER BY recipe_id",(rs,row)->rs.getString(1),owner(email)); }
    @Transactional public void addFavorite(String email,String recipeId) {
        long owner=owner(email); Long personal=null;
        if (recipeId.matches("personal-[1-9][0-9]{0,17}")) {
            personal=Long.parseLong(recipeId.substring(9));
            if (jdbc.queryForObject("SELECT count(*) FROM personal_recipes WHERE id=? AND adherent_id=?",Integer.class,personal,owner)==0)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        } else if (!PUBLIC_RECIPES.contains(recipeId)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Recette inconnue");
        jdbc.update("INSERT INTO nutrition_favorites(adherent_id,recipe_id,personal_recipe_id) VALUES (?,?,?) ON CONFLICT(adherent_id,recipe_id) DO NOTHING",owner,recipeId,personal);
    }
    @Transactional public void deleteFavorite(String email,String recipeId) { jdbc.update("DELETE FROM nutrition_favorites WHERE adherent_id=? AND recipe_id=?",owner(email),recipeId); }
    public History history(String email,LocalDate end) {
        // The year bound matches the ISO dates accepted by the frontend and avoids arithmetic overflow.
        if (end.getYear()<1 || end.getYear()>9999 || end.isBefore(LocalDate.of(1,1,7))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Date invalide");
        LocalDate start=end.minusDays(6);
        var records=meals.listRange(email,start,end);
        var days=new ArrayList<Day>();
        for(int i=0;i<7;i++) {
            LocalDate date=start.plusDays(i);
            var daily=records.stream().filter(meal->meal.date().equals(date)).toList();
            days.add(new Day(date,daily.size(),sum(daily.stream().map(Meal::totals).toList())));
        }
        int daysWithMeals=(int)days.stream().filter(day->day.mealCount()>0).count();
        var averages=new LinkedHashMap<String,Metric>(); var sampleDays=new LinkedHashMap<String,Integer>();
        for(String key:NUTRIENTS) {
            var known=days.stream().map(day->day.totals().get(key)).filter(metric->metric.value()!=null).toList();
            int count=known.size(); sampleDays.put(key,count);
            var total=known.stream().map(Metric::value).reduce(BigDecimal.ZERO,BigDecimal::add);
            averages.put(key,new Metric(count==0 ? null : total.divide(BigDecimal.valueOf(count),MathContext.DECIMAL128),
                count>0 && (count<daysWithMeals || known.stream().anyMatch(Metric::partial))));
        }
        return new History(start,end,days,averages,daysWithMeals,sampleDays);
    }
    static Map<String,Metric> sum(List<Map<String,Metric>> totals) {
        var result=new LinkedHashMap<String,Metric>();
        for(String key:NUTRIENTS) {
            var known=totals.stream().map(total->total.get(key)).filter(metric->metric.value()!=null).toList();
            result.put(key,new Metric(known.isEmpty() ? null : known.stream().map(Metric::value).reduce(BigDecimal.ZERO,BigDecimal::add),
                !known.isEmpty() && (known.size()<totals.size() || known.stream().anyMatch(Metric::partial))));
        }
        return result;
    }
}
