package com.fitnessfranchise.backend.nutrition;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import static com.fitnessfranchise.backend.nutrition.MealController.*;

@RestController
@RequestMapping("/api/me/recipes")
public class PersonalRecipeController {
    private final PersonalRecipeService service;
    public PersonalRecipeController(PersonalRecipeService service) { this.service=service; }
    @GetMapping public List<Recipe> list(Authentication auth) { return service.list(auth.getName()); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public Recipe add(Authentication auth,@Valid @RequestBody RecipeRequest request) { return service.add(auth.getName(),request); }
    @PutMapping("/{id}") public Recipe edit(Authentication auth,@PathVariable long id,@Valid @RequestBody RecipeRequest request) {
        return service.edit(auth.getName(),id,request);
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth,@PathVariable long id) { service.delete(auth.getName(),id); }
    @PostMapping(value="/{id}/photo",consumes="multipart/form-data")
    public PhotoResult upload(Authentication auth,@PathVariable long id,@RequestParam("photo") org.springframework.web.multipart.MultipartFile photo) {
        return new PhotoResult(service.upload(auth.getName(),id,photo));
    }
    @GetMapping("/{id}/photo")
    public org.springframework.http.ResponseEntity<byte[]> photo(Authentication auth,@PathVariable long id) {
        return org.springframework.http.ResponseEntity.ok().contentType(org.springframework.http.MediaType.IMAGE_JPEG)
            .header("Cache-Control","private, no-store").header("X-Content-Type-Options","nosniff").body(service.photo(auth.getName(),id));
    }
    public record PhotoResult(long photoVersion) {}
    public record RecipeRequest(@NotBlank @Size(max=120) String name,
        @NotNull @DecimalMin(value="0",inclusive=false) @DecimalMax("20") @Digits(integer=2,fraction=2) BigDecimal portions,
        @NotNull @Size(min=1,max=50) List<@NotNull @Valid Food> foods,
        @Size(max=3000) String instructions,
        @Size(max=500) String description,
        MealType category,
        @Min(1) @Max(1440) @Digits(integer=4,fraction=0) BigDecimal minutes) {}
    public record Recipe(long id,String name,BigDecimal portions,List<Food> foods,String instructions,
        Map<String,Metric> totals,Map<String,Metric> perPortion,long photoVersion,
        String description,MealType category,Integer minutes) {}
}
