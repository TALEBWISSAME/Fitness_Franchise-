package com.fitnessfranchise.backend.health;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import java.util.List;

@RestController
@RequestMapping("/api/coach/health/members")
public class HealthCoachController {
    private final HealthSharingService service;
    public HealthCoachController(HealthSharingService service) { this.service=service; }
    @GetMapping public ResponseEntity<List<HealthSharingService.Coach>> members(Authentication auth) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.members(auth.getName()));
    }
    @GetMapping("/{memberId}") public ResponseEntity<HealthSharingService.SharedRecord> read(Authentication auth,@PathVariable long memberId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.read(auth.getName(),memberId));
    }
}
