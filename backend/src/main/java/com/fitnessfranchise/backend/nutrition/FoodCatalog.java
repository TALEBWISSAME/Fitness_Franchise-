package com.fitnessfranchise.backend.nutrition;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FoodCatalog {
    private final JdbcTemplate jdbc;
    public FoodCatalog(JdbcTemplate jdbc) { this.jdbc=jdbc; }
    public record Entry(long id, String name, String state, String recipeKey, BigDecimal calories,
        BigDecimal protein, BigDecimal carbs, BigDecimal fat, String source, String sourceUrl) {}
    private List<Entry> query(String where, Object... args) {
        return jdbc.query("SELECT id,name,state,recipe_key,calories,protein,carbs,fat,source,source_url FROM public.food_catalog "+where,
            (rs,row)->new Entry(rs.getLong(1),rs.getString(2),rs.getString(3),rs.getString(4),rs.getBigDecimal(5),rs.getBigDecimal(6),rs.getBigDecimal(7),rs.getBigDecimal(8),rs.getString(9),rs.getString(10)),args);
    }
    public List<Entry> list() { return query("ORDER BY name,state"); }
    public Entry find(long id) { return query("WHERE id=?",id).stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Aliment absent du catalogue")); }
}
