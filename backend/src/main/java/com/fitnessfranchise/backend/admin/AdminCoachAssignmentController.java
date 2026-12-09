package com.fitnessfranchise.backend.admin;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fitnessfranchise.backend.assignment.CoachAssignmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@Validated
@RequestMapping("/api/admin/coach-assignments")
class AdminCoachAssignmentController {
    private final CoachAssignmentService assignments;

    AdminCoachAssignmentController(CoachAssignmentService assignments) {
        this.assignments = assignments;
    }

    @GetMapping
    CoachAssignmentService.Listing list(@RequestParam(defaultValue = "") @Size(max = 255) String search,
                                         @RequestParam(defaultValue = "ALL")
                                         CoachAssignmentService.AssignmentStatus status,
                                         @RequestParam(defaultValue = "0") @Min(0) int page) {
        return assignments.list(search, status, page);
    }

    @PutMapping("/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void assign(@PathVariable @Positive long memberId, @Valid @RequestBody AssignRequest request) {
        assignments.assign(memberId, request.coachId());
    }

    @DeleteMapping("/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@PathVariable @Positive long memberId) {
        assignments.remove(memberId);
    }

    record AssignRequest(@NotNull @Positive Long coachId) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported assignment field");
        }
    }
}
