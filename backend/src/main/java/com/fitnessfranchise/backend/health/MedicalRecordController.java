package com.fitnessfranchise.backend.health;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me/health")
public class MedicalRecordController {
    private final MedicalRecordService service;
    public MedicalRecordController(MedicalRecordService service) { this.service = service; }
    @GetMapping public RecordResponse get(Authentication auth) { return service.get(auth.getName()); }
    @PutMapping public RecordResponse update(Authentication auth, @Valid @RequestBody Measurements body) {
        return service.update(auth.getName(), body);
    }
    @PostMapping("/items") @ResponseStatus(HttpStatus.CREATED)
    public Item add(Authentication auth, @Valid @RequestBody ItemRequest body) {
        return service.add(auth.getName(), body);
    }
    @PutMapping("/items/{id}") public Item edit(Authentication auth, @PathVariable long id,
            @Valid @RequestBody ItemRequest body) { return service.edit(auth.getName(), id, body); }
    @DeleteMapping("/items/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth, @PathVariable long id) { service.delete(auth.getName(), id); }
    public record Measurements(
        @DecimalMin(value="0", inclusive=false) @DecimalMax("300") @Digits(integer=3, fraction=2) BigDecimal heightCm,
        @DecimalMin(value="0", inclusive=false) @DecimalMax("700") @Digits(integer=3, fraction=2) BigDecimal weightKg) {}
    public enum Category { INJURY, ALLERGY, LIMITATION }
    public record ItemRequest(@NotNull Category category, @NotBlank @Size(max=300) String description) {}
    public record Item(long id, Category category, String description) {}
    public record RecordResponse(BigDecimal heightCm, BigDecimal weightKg, List<Item> items) {}
}
