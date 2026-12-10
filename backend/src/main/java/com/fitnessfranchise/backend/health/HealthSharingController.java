package com.fitnessfranchise.backend.health;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/me/health/sharing")
public class HealthSharingController {
    private final HealthSharingService service;
    public HealthSharingController(HealthSharingService service) { this.service=service; }
    @GetMapping public ResponseEntity<HealthSharingService.State> state(Authentication auth) { return response(service.state(auth.getName())); }
    @PutMapping("/measurements/{field}") public ResponseEntity<HealthSharingService.State> measurement(Authentication auth,@PathVariable String field,@Valid @RequestBody Choice choice) {
        return response(service.choose(auth.getName(),"measurement",field,choice));
    }
    @PutMapping("/items/{id}") public ResponseEntity<HealthSharingService.State> item(Authentication auth,@PathVariable @Positive long id,@Valid @RequestBody Choice choice) {
        return response(service.choose(auth.getName(),"item",Long.toString(id),choice));
    }
    @PutMapping("/nutrition/{field}") public ResponseEntity<HealthSharingService.State> nutrition(Authentication auth,@PathVariable String field,@Valid @RequestBody Choice choice) {
        return response(service.choose(auth.getName(),"nutrition",field,choice));
    }
    @PostMapping("/revoke") public ResponseEntity<HealthSharingService.State> revoke(Authentication auth) { return response(service.revoke(auth.getName())); }
    private ResponseEntity<HealthSharingService.State> response(HealthSharingService.State state) { return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(state); }
    public record Choice(@NotNull @Positive Long expectedCoachId,@NotNull Boolean shared) {}
}
