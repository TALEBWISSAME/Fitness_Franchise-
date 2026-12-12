package com.fitnessfranchise.backend.health;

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

@WebMvcTest(MedicalRecordController.class)
@Import(WebConfig.class)
class MedicalRecordApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean MedicalRecordService service;
    @Test void sessionAndCsrfAreRequired() throws Exception {
        mvc.perform(get("/api/me/health")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/me/health/items").with(csrf()).contentType("application/json")
            .content("{\"category\":\"ALLERGY\",\"description\":\"Fictif\"}")).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/me/health/items/1").with(user("a@example.test").roles("MEMBER"))).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
    @Test void identityComesOnlyFromSession() throws Exception {
        mvc.perform(put("/api/me/health").with(user("a@example.test").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content("{\"heightCm\":170,\"weightKg\":65,\"adherentId\":999}" )).andExpect(status().isOk());
        verify(service).update(eq("a@example.test"), any());
        mvc.perform(delete("/api/me/health/items/42").with(user("b@example.test").roles("MEMBER")).with(csrf()))
            .andExpect(status().isNoContent());
        verify(service).delete("b@example.test", 42L);
    }
    @Test void invalidMeasurementsAndItemsAreRejected() throws Exception {
        for (String body : new String[]{"{\"heightCm\":0}", "{\"heightCm\":301}", "{\"weightKg\":701}", "{\"weightKg\":-1}", "{\"weightKg\":65.123}"}) {
            mvc.perform(put("/api/me/health").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isBadRequest());
        }
        for (String body : new String[]{"{}", "{\"category\":\"OTHER\",\"description\":\"Fictif\"}",
                "{\"category\":\"ALLERGY\",\"description\":\"   \"}",
                "{\"category\":\"INJURY\",\"description\":\"" + "x".repeat(301) + "\"}"}) {
            mvc.perform(post("/api/me/health/items").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isBadRequest());
        }
        verifyNoInteractions(service);
    }
    @Test void browserMayDeleteWithCsrf() throws Exception {
        mvc.perform(options("/api/me/health/items/1").header("Origin", "http://localhost:5173")
            .header("Access-Control-Request-Method", "DELETE").header("Access-Control-Request-Headers", "content-type,x-csrf-token"))
            .andExpect(status().isOk());
    }
}
