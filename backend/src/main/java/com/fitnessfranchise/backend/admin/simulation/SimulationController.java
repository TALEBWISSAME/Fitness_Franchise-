package com.fitnessfranchise.backend.admin.simulation;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/simulation")
public class SimulationController {
    private final SimulationService service;
    public SimulationController(SimulationService service) { this.service=service; }
    public record Configuration(@Min(30) @Max(90) Integer scenarioDays,
        @DecimalMin("0.05") @DecimalMax("100") BigDecimal speed) {}
    public record Advance(@Min(1) @Max(30) Integer days) {}
    public record Start(Boolean replaceCompleted) {}
    public record Reset(@Pattern(regexp="REINITIALISER") String confirmation) {}
    @GetMapping public Map<String,Object> view() { return service.view(); }
    @PutMapping("/configuration") public Map<String,Object> configure(@Valid @RequestBody Configuration body) { return service.configure(body.scenarioDays(),body.speed()); }
    @PostMapping("/start") public Map<String,Object> start(@RequestBody(required=false) Start body) {
        return service.start(body != null && Boolean.TRUE.equals(body.replaceCompleted()));
    }
    @PostMapping("/pause") public Map<String,Object> pause() { return service.pause(); }
    @PostMapping("/resume") public Map<String,Object> resume() { return service.resume(); }
    @PostMapping("/stop") public Map<String,Object> stop() { return service.stop(); }
    @PostMapping("/advance") public Map<String,Object> advance(@Valid @RequestBody Advance body) { return service.advance(body.days()); }
    @PostMapping("/reset") public Map<String,Object> reset(@Valid @RequestBody Reset body) { return service.reset(body.confirmation()); }
}
