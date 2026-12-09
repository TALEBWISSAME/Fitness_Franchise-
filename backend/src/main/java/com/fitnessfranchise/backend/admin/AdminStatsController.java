package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.auth.AdherentRepository;
import com.fitnessfranchise.backend.auth.Role;
import com.fitnessfranchise.backend.equipment.EquipmentRepository;
import com.fitnessfranchise.backend.activity.ActivityRepository;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AdminStatsController {
    private final AdherentRepository adherents;
    private final EquipmentRepository equipments;
    private final ActivityRepository activities;

    public AdminStatsController(AdherentRepository adherents, EquipmentRepository equipments, ActivityRepository activities) {
        this.adherents = adherents;
        this.equipments = equipments;
        this.activities = activities;
    }

    @GetMapping("/api/admin/stats/members/count")
    @Transactional(readOnly = true)
    public CountResponse memberCount() {
        return new CountResponse(adherents.countByRole(Role.MEMBER));
    }

    @GetMapping("/api/admin/stats/coaches/count")
    @Transactional(readOnly = true)
    public CountResponse coachCount() {
        return new CountResponse(adherents.countByRole(Role.COACH));
    }

    @GetMapping("/api/admin/stats/equipments/count")
    @Transactional(readOnly = true)
    public CountResponse equipmentCount() {
        return new CountResponse(equipments.count());
    }

    @GetMapping("/api/admin/stats/activities/count")
    @Transactional(readOnly = true)
    public CountResponse activityCount() {
        // Global total, including legacy activities with no owner; no completion status filter.
        return new CountResponse(activities.count());
    }

    @GetMapping("/api/admin/stats/activities/distribution")
    @Transactional(readOnly = true)
    public List<ActivityCategoryCount> activityDistribution() {
        return activities.countByEquipmentCategory().stream()
                .map(row -> new ActivityCategoryCount(row.getCategory(), row.getCount()))
                .toList();
    }

    public record CountResponse(long count) {}
    public record ActivityCategoryCount(String category, long count) {}
}
