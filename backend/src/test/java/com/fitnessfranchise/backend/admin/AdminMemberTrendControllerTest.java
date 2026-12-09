package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.auth.AdherentRepository;
import com.fitnessfranchise.backend.config.WebConfig;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.util.List;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AdminMemberTrendController.class)
@Import({WebConfig.class, AdminMemberTrendService.class})
class AdminMemberTrendControllerTest {
    private static final String PATH = "/api/admin/stats/members/trend";
    @Autowired MockMvc mvc;
    @MockitoBean AdherentRepository adherents;

    @ParameterizedTest @ValueSource(ints = {7, 30, 90, 365})
    void adminCanRequestAllowedPeriods(int days) throws Exception {
        when(adherents.memberRegistrationsBefore(any())).thenReturn(List.of());
        mvc.perform(get(PATH).param("days", String.valueOf(days)).with(user("admin").roles("ADMIN")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.days").value(days))
            .andExpect(jsonPath("$.points.length()").value(days))
            .andExpect(jsonPath("$.points[0].count").value(0)).andExpect(jsonPath("$.warning").isNotEmpty());
    }

    @Test void defaultPeriodIsThirtyDays() throws Exception {
        when(adherents.memberRegistrationsBefore(any())).thenReturn(List.of());
        mvc.perform(get(PATH).with(user("admin").roles("ADMIN")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.days").value(30));
    }

    @ParameterizedTest @ValueSource(strings = {"0", "1", "31", "-1", "366", "invalid"})
    void invalidPeriodsAreBadRequests(String days) throws Exception {
        mvc.perform(get(PATH).param("days", days).with(user("admin").roles("ADMIN")))
            .andExpect(status().isBadRequest());
        verifyNoInteractions(adherents);
    }

    @ParameterizedTest @ValueSource(strings = {"MEMBER", "COACH"})
    void otherRolesAreForbidden(String role) throws Exception {
        mvc.perform(get(PATH).with(user("account").roles(role))).andExpect(status().isForbidden());
        verifyNoInteractions(adherents);
    }

    @Test void anonymousIsUnauthorized() throws Exception {
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        verifyNoInteractions(adherents);
    }
}
