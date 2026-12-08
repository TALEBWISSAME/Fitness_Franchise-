package com.fitnessfranchise.backend.badges;

import org.springframework.security.core.Authentication;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me/badges")
public class BadgeController {
    private final BadgeService service;
    public BadgeController(BadgeService service) {this.service=service;}
    @GetMapping public ResponseEntity<BadgeService.View> list(Authentication auth) {return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.list(auth.getName()));}
    @PostMapping("/sync") public ResponseEntity<BadgeService.View> sync(Authentication auth) {return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.sync(auth.getName()));}
}
