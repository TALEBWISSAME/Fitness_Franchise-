package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.auth.AdherentRepository;
import com.fitnessfranchise.backend.auth.Role;
import com.fitnessfranchise.backend.equipment.EquipmentRepository;
import com.fitnessfranchise.backend.activity.ActivityRepository;
import com.fitnessfranchise.backend.config.WebConfig;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AdminStatsController.class)
@Import(WebConfig.class)
class AdminStatsControllerTest {
    private static final String PATH = "/api/admin/stats/members/count";
    private static final String COACH_PATH = "/api/admin/stats/coaches/count";
    private static final String EQUIPMENT_PATH = "/api/admin/stats/equipments/count";
    private static final String ACTIVITY_PATH = "/api/admin/stats/activities/count";
    @Autowired MockMvc mvc;
    @MockitoBean AdherentRepository adherents;
    @MockitoBean EquipmentRepository equipments;
    @MockitoBean ActivityRepository activities;

    @ParameterizedTest
    @ValueSource(longs = {0, 12, 2147483648L})
    void adminReceivesExactMemberCount(long count) throws Exception {
        when(adherents.countByRole(Role.MEMBER)).thenReturn(count);
        mvc.perform(get(PATH).with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk()).andExpect(content().json("{\"count\":" + count + "}"));
        verify(adherents).countByRole(Role.MEMBER);
        verifyNoMoreInteractions(adherents);
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH"})
    void nonAdminCannotReadCount(String role) throws Exception {
        mvc.perform(get(PATH).with(user("account").roles(role)))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("FORBIDDEN"));
        verifyNoInteractions(adherents);
    }

    @Test void anonymousCannotReadCount() throws Exception {
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        verifyNoInteractions(adherents);
    }

    @ParameterizedTest
    @ValueSource(longs = {0, 7, 2147483648L})
    void adminReceivesExactCoachCount(long count) throws Exception {
        when(adherents.countByRole(Role.COACH)).thenReturn(count);
        mvc.perform(get(COACH_PATH).with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk()).andExpect(content().json("{\"count\":" + count + "}"));
        verify(adherents).countByRole(Role.COACH);
        verifyNoMoreInteractions(adherents);
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH"})
    void nonAdminCannotReadCoachCount(String role) throws Exception {
        mvc.perform(get(COACH_PATH).with(user("account").roles(role)))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("FORBIDDEN"));
        verifyNoInteractions(adherents);
    }

    @Test void anonymousCannotReadCoachCount() throws Exception {
        mvc.perform(get(COACH_PATH)).andExpect(status().isUnauthorized());
        verifyNoInteractions(adherents);
    }

    @ParameterizedTest
    @ValueSource(longs = {0, 35, 2147483648L})
    void adminReceivesExactEquipmentCount(long count) throws Exception {
        when(equipments.count()).thenReturn(count);
        mvc.perform(get(EQUIPMENT_PATH).with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk()).andExpect(content().json("{\"count\":" + count + "}"));
        verify(equipments).count();
        verifyNoMoreInteractions(equipments);
        verifyNoInteractions(adherents);
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH"})
    void nonAdminCannotReadEquipmentCount(String role) throws Exception {
        mvc.perform(get(EQUIPMENT_PATH).with(user("account").roles(role)))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("FORBIDDEN"));
        verifyNoInteractions(equipments, adherents);
    }

    @Test void anonymousCannotReadEquipmentCount() throws Exception {
        mvc.perform(get(EQUIPMENT_PATH)).andExpect(status().isUnauthorized());
        verifyNoInteractions(equipments, adherents);
    }

    @ParameterizedTest
    @ValueSource(longs = {0, 13, 2147483648L})
    void adminReceivesGlobalActivityCountWithoutOwnerFilter(long count) throws Exception {
        when(activities.count()).thenReturn(count);
        mvc.perform(get(ACTIVITY_PATH).with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk()).andExpect(content().json("{\"count\":" + count + "}"));
        verify(activities).count();
        verifyNoMoreInteractions(activities);
        verifyNoInteractions(equipments, adherents);
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH"})
    void nonAdminCannotReadActivityCount(String role) throws Exception {
        mvc.perform(get(ACTIVITY_PATH).with(user("account").roles(role)))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("FORBIDDEN"));
        verifyNoInteractions(activities, equipments, adherents);
    }

    @Test void anonymousCannotReadActivityCount() throws Exception {
        mvc.perform(get(ACTIVITY_PATH)).andExpect(status().isUnauthorized());
        verifyNoInteractions(activities, equipments, adherents);
    }

    @Test void distributionExposesOnlyAggregateCategoriesAndCounts() throws Exception {
        var row = org.mockito.Mockito.mock(ActivityRepository.CategoryCount.class);
        when(row.getCategory()).thenReturn("Cardio");
        when(row.getCount()).thenReturn(7L);
        when(activities.countByEquipmentCategory()).thenReturn(java.util.List.of(row));
        mvc.perform(get("/api/admin/stats/activities/distribution").with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(content().json("[{\"category\":\"Cardio\",\"count\":7}]",
                        org.springframework.test.json.JsonCompareMode.STRICT));
    }

    @Test void distributionIsRestrictedToAdmin() throws Exception {
        var path = "/api/admin/stats/activities/distribution";
        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        for (String role : java.util.List.of("MEMBER", "COACH")) {
            mvc.perform(get(path).with(user("account").roles(role))).andExpect(status().isForbidden());
        }
        verifyNoInteractions(activities);
    }
}
