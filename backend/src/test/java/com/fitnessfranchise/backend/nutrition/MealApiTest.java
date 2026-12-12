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

@WebMvcTest(MealController.class)
@Import(WebConfig.class)
class MealApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean MealService service;
    private static final String BODY = "{\"name\":\"Repas fictif\",\"type\":\"LUNCH\",\"date\":\"2026-11-08\"}";
    @Test void sessionAndCsrfAreRequired() throws Exception {
        mvc.perform(get("/api/me/meals?date=2026-11-08")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/me/meals").with(csrf()).contentType("application/json").content(BODY)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/me/meals").with(user("a").roles("MEMBER")).contentType("application/json").content(BODY)).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
    @Test void identityComesFromSessionOnly() throws Exception {
        mvc.perform(post("/api/me/meals").with(user("a@example.test").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content(BODY.replace("}",",\"adherentId\":999}"))).andExpect(status().isCreated());
        verify(service).add(eq("a@example.test"), any());
    }
    @Test void invalidFieldsAndDatesAreRejected() throws Exception {
        for (String body : new String[]{"{}", BODY.replace("Repas fictif", " "), BODY.replace("LUNCH","OTHER"),
            BODY.replace("2026-11-08","2026-02-30"), BODY.replace("Repas fictif","x".repeat(121))}) {
            mvc.perform(post("/api/me/meals").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isBadRequest());
        }
        mvc.perform(get("/api/me/meals").with(user("a").roles("MEMBER"))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/me/meals?date=invalid").with(user("a").roles("MEMBER"))).andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }
    @Test void editsAndDeletesRequireSessionAndCsrfAndUseSessionIdentity() throws Exception {
        mvc.perform(put("/api/me/meals/1").with(csrf()).contentType("application/json").content(BODY)).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/me/meals/1").with(user("a").roles("MEMBER"))).andExpect(status().isForbidden());
        mvc.perform(put("/api/me/meals/1").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content(BODY))
            .andExpect(status().isOk());
        verify(service).edit(eq("a"),eq(1L),any());
        mvc.perform(delete("/api/me/meals/1").with(user("a").roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
        verify(service).delete("a",1L);
        mvc.perform(options("/api/me/meals/1").header("Origin","http://localhost:5173")
            .header("Access-Control-Request-Method","DELETE").header("Access-Control-Request-Headers","content-type,x-csrf-token"))
            .andExpect(status().isOk());
    }
    @Test void malformedFoodQuantitiesAndNutrientsAreRejected() throws Exception {
        for(String extra:new String[]{"\"recipeId\":\"../../external.jpg\"", "\"portions\":0", "\"portions\":21", "\"consumedPortions\":0", "\"consumedPortions\":21", "\"foods\":[null]",
            "\"foods\":[{\"name\":\"Fictif\",\"grams\":0}]", "\"foods\":[{\"name\":\"Fictif\",\"grams\":150,\"calories\":-1}]",
            "\"foods\":[{\"name\":\"Fictif\",\"grams\":1.234}]"}) {
            mvc.perform(post("/api/me/meals").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json")
                .content(BODY.replace("}",","+extra+"}"))).andExpect(status().isBadRequest());
        }
        verifyNoInteractions(service);
    }
}
