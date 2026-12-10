package com.fitnessfranchise.backend.nutrition;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me/meals")
public class MealController {
    private final MealService service;
    public MealController(MealService service) { this.service = service; }

    @GetMapping public List<Meal> list(Authentication auth,
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.list(auth.getName(), date);
    }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public Meal add(Authentication auth, @Valid @RequestBody MealRequest request) {
        return service.add(auth.getName(), request);
    }
    @PutMapping("/{id}") public Meal edit(Authentication auth, @PathVariable long id, @Valid @RequestBody MealRequest request) {
        return service.edit(auth.getName(), id, request);
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth, @PathVariable long id) { service.delete(auth.getName(), id); }
    @GetMapping("/{id}/photo") public org.springframework.http.ResponseEntity<byte[]> photo(Authentication auth,@PathVariable long id) {
        return org.springframework.http.ResponseEntity.ok().contentType(org.springframework.http.MediaType.IMAGE_JPEG)
            .header("Cache-Control","private, no-store").header("X-Content-Type-Options","nosniff").body(service.photo(auth.getName(),id));
    }
    public enum MealType { BREAKFAST, LUNCH, DINNER, SNACK }
    public record MealRequest(@NotBlank @Size(max=120) String name, @NotNull MealType type,
        @NotNull @com.fasterxml.jackson.annotation.JsonFormat(lenient=com.fasterxml.jackson.annotation.OptBoolean.FALSE) LocalDate date,
        @DecimalMin(value="0", inclusive=false) @DecimalMax("20") @Digits(integer=2,fraction=2) BigDecimal portions,
        @Size(max=50) List<@NotNull @Valid Food> foods,
        @DecimalMin(value="0", inclusive=false) @DecimalMax("20") @Digits(integer=2,fraction=2) BigDecimal consumedPortions,
        @Pattern(regexp="[a-z0-9-]{1,60}") String recipeId) {
        public MealRequest(String name, MealType type, LocalDate date) { this(name,type,date,null,null,null,null); }
    }
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties(ignoreUnknown=true)
    public record Food(@Size(max=200) String name,
        @NotNull @DecimalMin(value="0",inclusive=false) @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal grams,
        @DecimalMin("0") @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal calories,
        @DecimalMin("0") @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal protein,
        @DecimalMin("0") @DecimalMax("100000") @Digits(integer=6,fraction=2) BigDecimal carbs,
        @DecimalMin("0") @DecimalMax("100000") @Digits(integer=6,fraction=4) BigDecimal fat,
        Long foodId, String snapshotId, String source, String sourceUrl) {}
    public record Metric(BigDecimal value, boolean partial) {}
    public record Meal(long id, String name, MealType type, LocalDate date, BigDecimal portions, List<Food> foods,
        java.util.Map<String,Metric> totals, BigDecimal consumedPortions, java.util.Map<String,Metric> dishTotals, String recipeId, boolean hasPhoto) {}
}
