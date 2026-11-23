package com.fitnessfranchise.backend.training;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import static com.fitnessfranchise.backend.training.TrainingModels.*;

@RestController
@RequestMapping("/api/training")
public class TrainingController {
    private final TrainingService service;
    public TrainingController(TrainingService service) { this.service=service; }
    @GetMapping("/context") public Context context(Authentication a) { return service.context(a.getName()); }
    @GetMapping("/programs") public List<Program> programs(Authentication a) { return service.programs(a.getName()); }
    @PostMapping("/programs") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Long> create(Authentication a,@Valid @RequestBody ProgramRequest request) {
        return Map.of("id",service.create(a.getName(),request));
    }
    @PutMapping("/exercises/{id}/result") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveResult(Authentication a,@PathVariable long id,@Valid @RequestBody ResultRequest request) {
        service.saveResult(a.getName(),id,request);
    }
}
