package com.fitnessfranchise.backend.badges;

import com.fitnessfranchise.backend.config.WebConfig;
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

@WebMvcTest(BadgeController.class)
@Import(WebConfig.class)
class BadgeApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean BadgeService service;
    @Test void identityComesFromSessionAndSyncRequiresCsrf() throws Exception {
        mvc.perform(get("/api/me/badges")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/me/badges/sync").with(user("a").roles("MEMBER"))).andExpect(status().isForbidden());
        verifyNoInteractions(service);
        mvc.perform(get("/api/me/badges?adherentId=999").with(user("a").roles("MEMBER"))).andExpect(status().isOk());verify(service).list("a");
        mvc.perform(post("/api/me/badges/sync").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"completedSessions\":999,\"adherentId\":999}"))
            .andExpect(status().isOk());verify(service).sync("a");
    }
}
