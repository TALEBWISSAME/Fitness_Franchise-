package com.fitnessfranchise.backend.admin;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/coaches")
class AdminCoachController {
    private final AdminCoachService coaches;

    AdminCoachController(AdminCoachService coaches) {
        this.coaches = coaches;
    }

    @GetMapping
    AdminCoachService.Listing list(@RequestParam(defaultValue = "") @Size(max = 255) String search,
                                   @RequestParam(defaultValue = "ALL") AdminCoachService.AccountStatus status,
                                   @RequestParam(defaultValue = "0") @Min(0) int page) {
        return coaches.list(search, status, page);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminCoachService.Coach create(@Valid @RequestBody CreateRequest request) {
        return coaches.create(request.email(), request.firstName(), request.lastName());
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void update(@PathVariable long id, @Valid @RequestBody IdentityRequest request) {
        coaches.updateIdentity(id, request.firstName(), request.lastName());
    }

    @PutMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateStatus(@PathVariable long id, @Valid @RequestBody StatusRequest request) {
        coaches.updateStatus(id, request.blocked());
    }

    record CreateRequest(@NotBlank @Email @Size(max = 254) String email,
                         @NotBlank @Size(max = 100) String firstName,
                         @NotBlank @Size(max = 100) String lastName) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported coach field");
        }
    }

    record IdentityRequest(@NotBlank @Size(max = 100) String firstName,
                           @NotBlank @Size(max = 100) String lastName) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported coach field");
        }
    }

    record StatusRequest(@NotNull Boolean blocked) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported coach field");
        }
    }
}
