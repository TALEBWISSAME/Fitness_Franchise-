package com.fitnessfranchise.backend.admin;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/members")
class AdminMemberController {
    private final AdminMemberService members;

    AdminMemberController(AdminMemberService members) {
        this.members = members;
    }

    @GetMapping
    AdminMemberService.Listing list(@RequestParam(defaultValue = "") @Size(max = 255) String search,
                                    @RequestParam(defaultValue = "ALL") AdminMemberService.AccountStatus status,
                                    @RequestParam(defaultValue = "ALL") AdminMemberService.Verification verification,
                                    @RequestParam(defaultValue = "0") @Min(0) int page) {
        return members.list(search, status, verification, page);
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void update(@PathVariable long id, @Valid @RequestBody IdentityRequest request) {
        members.updateIdentity(id, request.firstName(), request.lastName(), request.displayName());
    }

    @PutMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateStatus(@PathVariable long id, @Valid @RequestBody StatusRequest request) {
        members.updateStatus(id, request.blocked());
    }

    record IdentityRequest(@Size(max = 100) String firstName, @Size(max = 100) String lastName,
                           @NotBlank @Size(max = 100) String displayName) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported account field");
        }
    }

    record StatusRequest(@NotNull Boolean blocked) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported account field");
        }
    }
}
