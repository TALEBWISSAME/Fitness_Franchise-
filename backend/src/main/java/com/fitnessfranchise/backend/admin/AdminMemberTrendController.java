package com.fitnessfranchise.backend.admin;

import org.springframework.web.bind.annotation.*;

@RestController
public class AdminMemberTrendController {
    private final AdminMemberTrendService service;

    public AdminMemberTrendController(AdminMemberTrendService service) { this.service = service; }

    @GetMapping("/api/admin/stats/members/trend")
    public AdminMemberTrendService.Trend trend(@RequestParam(defaultValue = "30") int days) {
        return service.trend(days);
    }
}
