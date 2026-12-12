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

@WebMvcTest(FoodCatalogController.class)
@Import(WebConfig.class)
class FoodCatalogApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean FoodCatalog catalog;
    @Test void catalogRequiresSession() throws Exception {
        mvc.perform(get("/api/foods")).andExpect(status().isUnauthorized());
        verifyNoInteractions(catalog);
        mvc.perform(get("/api/foods").with(user("a@example.test").roles("MEMBER"))).andExpect(status().isOk());
        verify(catalog).list();
    }
}
