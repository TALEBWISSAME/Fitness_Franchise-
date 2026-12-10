package com.fitnessfranchise.backend.badges;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me/badges/sessions")
public class WorkoutSessionController {
    private final WorkoutSessionService service;
    public WorkoutSessionController(WorkoutSessionService service){this.service=service;}
    public record Completion(@Size(max=30) List<@NotNull @Positive Long> activityIds,@Positive Long programId) {}
    public record Change(@NotNull State status) {}
    public enum State { CANCELLED,DELETED }
    private <T> ResponseEntity<T> response(T data){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data);}
    @GetMapping public ResponseEntity<List<WorkoutSessionService.Session>> list(Authentication a){return response(service.list(a.getName()));}
    @PostMapping("/complete") public ResponseEntity<WorkoutSessionService.Result> complete(Authentication a,@Valid @RequestBody Completion body){return response(service.complete(a.getName(),body));}
    @PutMapping("/{id}/state") public ResponseEntity<WorkoutSessionService.Result> change(Authentication a,@PathVariable long id,@Valid @RequestBody Change body){return response(service.change(a.getName(),id,body.status()));}
}
