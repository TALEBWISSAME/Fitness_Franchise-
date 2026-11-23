package com.fitnessfranchise.backend.training;

import com.fitnessfranchise.backend.auth.Role;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fitnessfranchise.backend.goal.WeeklyGoalController.IntegerTargetDeserializer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class TrainingModels {
    private TrainingModels() {}
    public record Member(long id, String displayName) {}
    public record Context(Role role, List<Member> members) {}
    public record ProgramRequest(@NotNull @Positive Long memberId, @NotBlank @Size(max=120) String title,
        @NotNull LocalDate scheduledDate, @Size(max=1000) String notes,
        @NotEmpty @Size(max=30) List<@NotNull @Valid ExerciseRequest> exercises) {}
    public record ExerciseRequest(@NotBlank @Size(max=120) String name,
        @NotNull @Min(1) @Max(30) @JsonDeserialize(using=IntegerTargetDeserializer.class) Integer sets,
        @NotNull @Min(1) @Max(200) @JsonDeserialize(using=IntegerTargetDeserializer.class) Integer repetitions,
        @NotNull @DecimalMin("0") @DecimalMax("1000") @Digits(integer=4,fraction=2) BigDecimal weightKg) {}
    public record ResultRequest(@NotNull Boolean completed,
        @NotNull @Min(1) @Max(30) @JsonDeserialize(using=IntegerTargetDeserializer.class) Integer sets,
        @NotNull @Min(1) @Max(200) @JsonDeserialize(using=IntegerTargetDeserializer.class) Integer repetitions,
        @NotNull @DecimalMin("0") @DecimalMax("1000") @Digits(integer=4,fraction=2) BigDecimal weightKg,
        @NotNull LocalDate performedDate) {}
    public record Exercise(long id, String name, int sets, int repetitions, BigDecimal weightKg, ResultRequest result) {}
    public record Program(long id, long memberId, String memberName, String title,
        LocalDate scheduledDate, String notes, List<Exercise> exercises) {}
}
