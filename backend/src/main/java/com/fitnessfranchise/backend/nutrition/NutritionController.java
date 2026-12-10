package com.fitnessfranchise.backend.nutrition;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import static com.fitnessfranchise.backend.nutrition.MealController.Metric;

@RestController
@RequestMapping("/api/me/nutrition")
public class NutritionController {
    private final NutritionService service;
    public NutritionController(NutritionService service) { this.service = service; }
    @GetMapping("/goals") public Goals goals(Authentication auth) { return service.goals(auth.getName()); }
    @PutMapping("/goals") public Goals saveGoals(Authentication auth, @Valid @RequestBody Goals goals) {
        return service.saveGoals(auth.getName(), goals);
    }
    @DeleteMapping("/goals") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGoals(Authentication auth) { service.deleteGoals(auth.getName()); }
    // POST variants also support the project's existing cross-origin development policy.
    @PostMapping("/goals/reset") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetGoals(Authentication auth) { service.deleteGoals(auth.getName()); }
    @GetMapping("/favorites") public List<String> favorites(Authentication auth) { return service.favorites(auth.getName()); }
    @PostMapping("/favorites") @ResponseStatus(HttpStatus.CREATED)
    public Favorite addFavorite(Authentication auth, @Valid @RequestBody Favorite favorite) {
        service.addFavorite(auth.getName(), favorite.recipeId()); return favorite;
    }
    @DeleteMapping("/favorites/{recipeId}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFavorite(Authentication auth, @PathVariable String recipeId) { service.deleteFavorite(auth.getName(), recipeId); }
    @PostMapping("/favorites/remove") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFavorite(Authentication auth, @Valid @RequestBody Favorite favorite) { service.deleteFavorite(auth.getName(), favorite.recipeId()); }
    @GetMapping("/history") public History history(Authentication auth,
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate end) { return service.history(auth.getName(), end); }

    public record Goals(
        @DecimalMin(value="0",inclusive=false) @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal calories,
        @DecimalMin(value="0",inclusive=false) @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal protein,
        @DecimalMin(value="0",inclusive=false) @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal carbs,
        @DecimalMin(value="0",inclusive=false) @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal fat) {}
    public record Favorite(@NotNull @Pattern(regexp="[a-z0-9-]{1,60}") String recipeId) {}
    public record Day(LocalDate date, int mealCount, Map<String,Metric> totals) {}
    public record History(LocalDate start, LocalDate end, List<Day> days, Map<String,Metric> average,
        int daysWithMeals, Map<String,Integer> averageSampleDays) {}
}
