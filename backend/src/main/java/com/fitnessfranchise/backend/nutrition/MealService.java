package com.fitnessfranchise.backend.nutrition;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import static com.fitnessfranchise.backend.nutrition.MealController.*;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly=true)
public class MealService {
    private final com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
    private final AccountStore accounts;
    private final JdbcTemplate jdbc;
    private final FoodCatalog catalog;
    public MealService(AccountStore accounts, JdbcTemplate jdbc, FoodCatalog catalog) { this.accounts=accounts; this.jdbc=jdbc; this.catalog=catalog; }
    private Long owner(String email) {
        if (email == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        var account = accounts.findByEmail(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (account.role() != Role.MEMBER) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        Long id = account.id();
        if (id == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return id;
    }
    public List<Meal> list(String email, LocalDate date) {
        return listRange(email,date,date);
    }
    public List<Meal> listRange(String email, LocalDate start, LocalDate end) {
        return jdbc.query("SELECT id, name, meal_type, meal_date, portions, foods, consumed_portions, recipe_id, photo IS NOT NULL FROM public.meals WHERE adherent_id=? AND meal_date BETWEEN ? AND ? ORDER BY meal_date,id",
            (rs, row) -> meal(rs.getLong(1),rs.getString(2),MealType.valueOf(rs.getString(3)),rs.getObject(4,LocalDate.class),rs.getBigDecimal(5),decode(rs.getString(6)),rs.getBigDecimal(7),rs.getString(8),rs.getBoolean(9)),
            owner(email), start, end);
    }
    @Transactional public Meal add(String email, MealRequest request) {
        Long owner=owner(email);
        List<Food> recipeFoods=List.of();
        Long sourceRecipeId=null;
        if(request.recipeId()!=null && request.recipeId().startsWith("personal-")) {
            String recipeId=request.recipeId().substring("personal-".length());
            if(!recipeId.matches("[1-9][0-9]{0,17}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            sourceRecipeId=Long.parseLong(recipeId);
            recipeFoods=jdbc.query("SELECT foods FROM personal_recipes WHERE id=? AND adherent_id=?",
                (rs,row)->decode(rs.getString(1)),Long.parseLong(recipeId),owner)
                .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        }
        var foods=resolve(request,recipeFoods);
        var consumed=consumed(request);
        Long id = jdbc.queryForObject("INSERT INTO public.meals(adherent_id,name,meal_type,meal_date,portions,foods,consumed_portions,recipe_id) VALUES (?,?,?,?,?,?::jsonb,?,?) RETURNING id",
            Long.class, owner, request.name().strip(), request.type().name(), request.date(), portions(request), encode(foods),consumed,request.recipeId());
        if(sourceRecipeId!=null) jdbc.update("UPDATE meals SET photo=(SELECT photo FROM personal_recipes WHERE id=? AND adherent_id=?) WHERE id=? AND adherent_id=?",
            sourceRecipeId,owner,id,owner);
        return response(id,request,foods);
    }
    @Transactional public Meal edit(String email, long id, MealRequest request) {
        Long owner=owner(email);
        var previous=jdbc.query("SELECT foods FROM public.meals WHERE id=? AND adherent_id=?",(rs,row)->decode(rs.getString(1)),id,owner)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        var foods=resolve(request,previous);
        var consumed=consumed(request);
        int changed = jdbc.update("UPDATE public.meals SET name=?,meal_type=?,meal_date=?,portions=?,foods=?::jsonb,consumed_portions=?,recipe_id=? WHERE id=? AND adherent_id=?",
            request.name().strip(),request.type().name(),request.date(),portions(request),encode(foods),consumed,request.recipeId(),id,owner);
        requireFound(changed);
        return response(id,request,foods);
    }
    @Transactional public void delete(String email, long id) {
        requireFound(jdbc.update("DELETE FROM public.meals WHERE id=? AND adherent_id=?",id,owner(email)));
    }
    public byte[] photo(String email,long id) {
        return jdbc.query("SELECT photo FROM meals WHERE id=? AND adherent_id=? AND photo IS NOT NULL",(rs,row)->rs.getBytes(1),id,owner(email))
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
    private void requireFound(int changed) { if(changed==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND); }
    private java.math.BigDecimal portions(MealRequest request) { return request.portions()==null ? java.math.BigDecimal.ONE : request.portions(); }
    private List<Food> foods(MealRequest request) { return request.foods()==null ? List.of() : request.foods(); }
    private java.math.BigDecimal consumed(MealRequest request) {
        var consumed=request.consumedPortions()==null ? portions(request) : request.consumedPortions();
        if(consumed.compareTo(portions(request))>0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Les portions consommées ne peuvent pas dépasser les portions préparées");
        return consumed;
    }
    private Meal response(long id, MealRequest request, List<Food> foods) { return meal(id,request.name().strip(),request.type(),request.date(),portions(request),foods,consumed(request),request.recipeId(),
        Boolean.TRUE.equals(jdbc.queryForObject("SELECT photo IS NOT NULL FROM meals WHERE id=?",Boolean.class,id))); }
    private Meal meal(long id,String name,MealType type,LocalDate date,java.math.BigDecimal portions,List<Food> foods,java.math.BigDecimal consumed,String recipeId,boolean hasPhoto) {
        var dish=totals(foods);
        var eaten=new java.util.LinkedHashMap<String,Metric>();
        dish.forEach((key,metric)->eaten.put(key,new Metric(metric.value()==null ? null : metric.value().multiply(consumed).divide(portions,java.math.MathContext.DECIMAL128),metric.partial())));
        return new Meal(id,name,type,date,portions,foods,eaten,consumed,dish,recipeId,hasPhoto);
    }
    String encode(List<Food> foods) {
        try { return mapper.writeValueAsString(foods); }
        catch(com.fasterxml.jackson.core.JsonProcessingException ex) { throw new IllegalStateException("Invalid food data",ex); }
    }
    List<Food> decode(String json) {
        try {
            var foods=List.of(mapper.readValue(json,Food[].class));
            var result=new java.util.ArrayList<Food>();
            for(int i=0;i<foods.size();i++) {
                Food food=foods.get(i);
                result.add(copy(food,food.grams(),food.snapshotId()==null ? "legacy-"+i : food.snapshotId()));
            }
            return result;
        }
        catch(com.fasterxml.jackson.core.JsonProcessingException ex) { throw new IllegalStateException("Invalid stored food data",ex); }
    }
    private Food copy(Food food,java.math.BigDecimal grams,String snapshotId) {
        return new Food(food.name(),grams,food.calories(),food.protein(),food.carbs(),food.fat(),food.foodId(),snapshotId,
            food.source()==null ? "Saisie manuelle historique" : food.source(),food.sourceUrl());
    }
    List<Food> resolve(MealRequest request,List<Food> previous) {
        var resolved=new java.util.ArrayList<Food>();
        for(Food input:foods(request)) {
            if(input.snapshotId()!=null) {
                Food saved=previous.stream().filter(f->input.snapshotId().equals(f.snapshotId()) && java.util.Objects.equals(f.foodId(),input.foodId()))
                    .findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Référence historique invalide"));
                resolved.add(copy(saved,input.grams(),saved.snapshotId()));
            } else {
                if(input.foodId()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choisissez un aliment du catalogue");
                var entry=catalog.find(input.foodId());
                resolved.add(new Food(entry.name()+(entry.state()==null ? "" : " ("+entry.state()+")"),input.grams(),entry.calories(),entry.protein(),entry.carbs(),entry.fat(),
                    entry.id(),java.util.UUID.randomUUID().toString(),entry.source(),entry.sourceUrl()));
            }
        }
        return resolved;
    }
    java.util.Map<String,Metric> totals(List<Food> foods) {
        var result=new java.util.LinkedHashMap<String,Metric>();
        for(String key:List.of("calories","protein","carbs","fat")) {
            java.math.BigDecimal sum=java.math.BigDecimal.ZERO; int known=0;
            for(Food food:foods) {
                var value=switch(key) { case "calories"->food.calories(); case "protein"->food.protein(); case "carbs"->food.carbs(); default->food.fat(); };
                if(value!=null) { sum=sum.add(value.multiply(food.grams()).movePointLeft(2));known++; }
            }
            result.put(key,new Metric(known==0 ? null : sum,known>0 && known<foods.size()));
        }
        return result;
    }
}
