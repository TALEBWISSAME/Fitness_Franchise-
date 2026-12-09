package com.fitnessfranchise.backend.admin;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fitnessfranchise.backend.equipment.EquipmentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/equipments")
@Validated
class AdminEquipmentController {
    private final AdminEquipmentService equipments;

    AdminEquipmentController(AdminEquipmentService equipments) {
        this.equipments = equipments;
    }

    @GetMapping
    AdminEquipmentService.Listing list(@RequestParam(defaultValue = "") @Size(max = 255) String search,
                                       @RequestParam(defaultValue = "ALL") AdminEquipmentService.EquipmentFilter status,
                                       @RequestParam(defaultValue = "") @Size(max = 50) String category,
                                       @RequestParam(defaultValue = "0") @Min(0) int page) {
        return equipments.list(search, status, category, page);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminEquipmentService.Machine create(@Valid @RequestBody EquipmentRequest request) {
        return equipments.create(request.name(), request.type(), request.category(), request.status());
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void update(@PathVariable @Min(1) long id, @Valid @RequestBody EquipmentRequest request) {
        equipments.update(id, request.name(), request.type(), request.category(), request.status());
    }

    @PutMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateStatus(@PathVariable @Min(1) long id, @Valid @RequestBody StatusRequest request) {
        equipments.updateStatus(id, request.status());
    }

    record EquipmentRequest(@NotBlank @Size(max = 120) String name,
                            @NotBlank @Size(max = 50) String type,
                            @NotBlank @Size(max = 50) String category,
                            @NotNull EquipmentStatus status) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported equipment field");
        }
    }

    record StatusRequest(@NotNull EquipmentStatus status) {
        @JsonAnySetter void rejectExtraField(String name, Object value) {
            throw new IllegalArgumentException("Unsupported equipment field");
        }
    }
}
