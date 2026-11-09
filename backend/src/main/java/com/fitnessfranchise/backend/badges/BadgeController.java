package com.fitnessfranchise.backend.badges;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me/badges")
public class BadgeController {
    private final BadgeService service;
    public BadgeController(BadgeService service) {this.service=service;}
    @GetMapping public BadgeService.View list(Authentication auth) {return service.list(auth.getName());}
    @PostMapping("/sync") public BadgeService.View sync(Authentication auth) {return service.sync(auth.getName());}
}
