package com.fitnessfranchise.backend.nutrition;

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

@WebMvcTest(NutritionController.class)
@Import(WebConfig.class)
class NutritionApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean NutritionService service;
    @Test void allReadsRequireSessionAndWritesRequireCsrf() throws Exception {
        for(String path:new String[]{"/goals","/favorites","/history?end=2026-12-07"})
            mvc.perform(get("/api/me/nutrition"+path)).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/me/nutrition/goals").with(user("a").roles("MEMBER")).contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/me/nutrition/favorites").with(user("a").roles("MEMBER")).contentType("application/json").content("{\"recipeId\":\"salade\"}"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/me/nutrition/favorites/remove").with(user("a").roles("MEMBER")).contentType("application/json").content("{\"recipeId\":\"salade\"}"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/me/nutrition/goals/reset").with(user("a").roles("MEMBER"))).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
    @Test void writesUseSessionIdentityAndPostRemovalSupportsExistingCors() throws Exception {
        mvc.perform(put("/api/me/nutrition/goals").with(user("owner@example.test").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content("{\"calories\":2000,\"adherentId\":999}" )).andExpect(status().isOk());
        verify(service).saveGoals(eq("owner@example.test"),any());
        mvc.perform(post("/api/me/nutrition/favorites").with(user("owner@example.test").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content("{\"recipeId\":\"salade\",\"adherentId\":999}" )).andExpect(status().isCreated());
        verify(service).addFavorite("owner@example.test","salade");
        mvc.perform(post("/api/me/nutrition/favorites/remove").with(user("owner@example.test").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content("{\"recipeId\":\"salade\"}" )).andExpect(status().isNoContent());
        verify(service).deleteFavorite("owner@example.test","salade");
        mvc.perform(post("/api/me/nutrition/goals/reset").with(user("owner@example.test").roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
        verify(service).deleteGoals("owner@example.test");
        mvc.perform(options("/api/me/nutrition/favorites/remove").header("Origin","http://localhost:5173").header("Access-Control-Request-Method","POST"))
            .andExpect(status().isOk());
    }
    @Test void invalidGoalsRecipeIdentifiersAndHistoryDatesAreRejected() throws Exception {
        for(String value:new String[]{"0","-1","100001","1.001","\"NaN\""})
            mvc.perform(put("/api/me/nutrition/goals").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"calories\":"+value+"}"))
                .andExpect(status().isBadRequest());
        for(String id:new String[]{"","../secret","Bad Id","x".repeat(61)})
            mvc.perform(post("/api/me/nutrition/favorites").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"recipeId\":\""+id+"\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/me/nutrition/history?end=2026-02-30").with(user("a").roles("MEMBER"))).andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }
}
