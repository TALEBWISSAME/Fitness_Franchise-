package com.fitnessfranchise.backend.nutrition;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.LocalDate;
import java.util.List;
import java.util.LinkedHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static com.fitnessfranchise.backend.nutrition.MealController.*;
import static com.fitnessfranchise.backend.nutrition.PersonalRecipeController.*;

@Service
@Transactional(readOnly=true)
public class PersonalRecipeService {
    private final AccountStore accounts;
    private final JdbcTemplate jdbc;
    private final MealService meals;
    public PersonalRecipeService(AccountStore accounts,JdbcTemplate jdbc,MealService meals) { this.accounts=accounts;this.jdbc=jdbc;this.meals=meals; }
    private long owner(String email) {
        var account = accounts.findByEmail(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (account.role() != Role.MEMBER) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return account.id();
    }
    public List<Recipe> list(String email) {
        return jdbc.query("SELECT id,name,portions,foods,instructions,photo_version,description,category,minutes FROM personal_recipes WHERE adherent_id=? ORDER BY id DESC",
            (rs,row)->recipe(rs.getLong(1),rs.getString(2),rs.getBigDecimal(3),meals.decode(rs.getString(4)),rs.getString(5),rs.getLong(6),
                rs.getString(7),rs.getString(8)==null ? null : MealType.valueOf(rs.getString(8)),rs.getObject(9,Integer.class)),owner(email));
    }
    @Transactional public Recipe add(String email,RecipeRequest request) {
        long owner=owner(email);
        var foods=resolve(request,List.of());
        long id=jdbc.queryForObject("INSERT INTO personal_recipes(adherent_id,name,portions,foods,instructions,description,category,minutes) VALUES (?,?,?,?::jsonb,?,?,?,?) RETURNING id",
            Long.class,owner,request.name().strip(),request.portions(),meals.encode(foods),instructions(request),description(request),category(request),minutes(request));
        return recipe(id,request.name().strip(),request.portions(),foods,instructions(request),0,description(request),request.category(),minutes(request));
    }
    @Transactional public Recipe edit(String email,long id,RecipeRequest request) {
        long owner=owner(email);
        var previous=jdbc.query("SELECT foods FROM personal_recipes WHERE id=? AND adherent_id=?",(rs,row)->meals.decode(rs.getString(1)),id,owner)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        var foods=resolve(request,previous);
        requireFound(jdbc.update("UPDATE personal_recipes SET name=?,portions=?,foods=?::jsonb,instructions=?,description=?,category=?,minutes=? WHERE id=? AND adherent_id=?",
            request.name().strip(),request.portions(),meals.encode(foods),instructions(request),description(request),category(request),minutes(request),id,owner));
        return recipe(id,request.name().strip(),request.portions(),foods,instructions(request),
            jdbc.queryForObject("SELECT photo_version FROM personal_recipes WHERE id=? AND adherent_id=?",Long.class,id,owner),description(request),request.category(),minutes(request));
    }
    @Transactional public void delete(String email,long id) {
        requireFound(jdbc.update("DELETE FROM personal_recipes WHERE id=? AND adherent_id=?",id,owner(email)));
    }
    @Transactional public long upload(String email,long id,org.springframework.web.multipart.MultipartFile file) {
        long owner=owner(email);
        if(jdbc.queryForObject("SELECT count(*) FROM personal_recipes WHERE id=? AND adherent_id=?",Integer.class,id,owner)==0)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        byte[] photo=RecipeImage.normalize(file);
        return jdbc.queryForObject("UPDATE personal_recipes SET photo=?,photo_version=photo_version+1 WHERE id=? AND adherent_id=? RETURNING photo_version",
            Long.class,photo,id,owner);
    }
    public byte[] photo(String email,long id) {
        return jdbc.query("SELECT photo FROM personal_recipes WHERE id=? AND adherent_id=? AND photo IS NOT NULL",(rs,row)->rs.getBytes(1),id,owner(email))
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
    private void requireFound(int changed) { if(changed==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND); }
    private String instructions(RecipeRequest request) { return request.instructions()==null ? "" : request.instructions().strip(); }
    private String description(RecipeRequest request) { return request.description()==null || request.description().isBlank() ? null : request.description().strip(); }
    private String category(RecipeRequest request) { return request.category()==null ? null : request.category().name(); }
    private Integer minutes(RecipeRequest request) { return request.minutes()==null ? null : request.minutes().intValueExact(); }
    private List<Food> resolve(RecipeRequest request,List<Food> previous) {
        return meals.resolve(new MealRequest(request.name(),MealType.LUNCH,LocalDate.now(),request.portions(),request.foods(),request.portions(),null),previous);
    }
    private Recipe recipe(long id,String name,BigDecimal portions,List<Food> foods,String instructions,long photoVersion,String description,MealType category,Integer minutes) {
        var totals=meals.totals(foods);
        var perPortion=new LinkedHashMap<String,Metric>();
        totals.forEach((key,metric)->perPortion.put(key,new Metric(metric.value()==null ? null : metric.value().divide(portions,MathContext.DECIMAL128),metric.partial())));
        return new Recipe(id,name,portions,foods,instructions,totals,perPortion,photoVersion,description,category,minutes);
    }
}
