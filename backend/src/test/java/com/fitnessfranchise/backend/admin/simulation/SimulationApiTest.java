package com.fitnessfranchise.backend.admin.simulation;

import com.fitnessfranchise.backend.config.WebConfig;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(SimulationController.class)
@Import(WebConfig.class)
class SimulationApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean SimulationService service;

    @Test void everySimulationRouteRemainsAdminOnlyAndStateChangesRequireCsrf() throws Exception {
        mvc.perform(get("/api/admin/simulation")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/simulation").with(user("member").roles("MEMBER"))).andExpect(status().isForbidden());
        verifyNoInteractions(service);
        when(service.view()).thenReturn(Map.of("status","IDLE"));
        mvc.perform(get("/api/admin/simulation").with(user("admin").roles("ADMIN")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("IDLE"));
        verify(service).view();
        mvc.perform(post("/api/admin/simulation/start").with(user("admin").roles("ADMIN")))
            .andExpect(status().isForbidden());
        verify(service,never()).start();
        when(service.start(false)).thenReturn(Map.of("status","RUNNING"));
        mvc.perform(post("/api/admin/simulation/start").with(user("admin").roles("ADMIN")).with(csrf())
                .contentType("application/json").content("{}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("RUNNING"));
        verify(service).start(false);
        when(service.start(true)).thenReturn(Map.of("status","RUNNING","scenarioDays",30));
        mvc.perform(post("/api/admin/simulation/start").with(user("admin").roles("ADMIN")).with(csrf())
                .contentType("application/json").content("{\"replaceCompleted\":true}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("RUNNING"));
        verify(service).start(true);
    }
}
