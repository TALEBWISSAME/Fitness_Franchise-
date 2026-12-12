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

@WebMvcTest(PersonalRecipeController.class)
@Import(WebConfig.class)
class PersonalRecipeApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean PersonalRecipeService service;
    private static final String BODY="{\"name\":\"Recette fictive\",\"portions\":2,\"foods\":[{\"foodId\":20444,\"grams\":140}]}";
    @Test void photosRequireSessionCsrfAndUseSessionIdentity() throws Exception {
        var file=new org.springframework.mock.web.MockMultipartFile("photo","fictif.png","image/png",new byte[]{1});
        mvc.perform(get("/api/me/recipes/1/photo")).andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/me/recipes/1/photo").file(file).with(user("a").roles("MEMBER"))).andExpect(status().isForbidden());
        verifyNoInteractions(service);
        mvc.perform(multipart("/api/me/recipes/1/photo").file(file).with(user("a").roles("MEMBER")).with(csrf())).andExpect(status().isOk());
        verify(service).upload(eq("a"),eq(1L),any());
    }
    @Test void sessionCsrfAndSessionOwnerAreRequired() throws Exception {
        mvc.perform(get("/api/me/recipes")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/me/recipes").with(user("a").roles("MEMBER")).contentType("application/json").content(BODY)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/me/recipes/1").with(user("a").roles("MEMBER"))).andExpect(status().isForbidden());
        verifyNoInteractions(service);
        mvc.perform(post("/api/me/recipes").with(user("a@example.test").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content(BODY.substring(0,BODY.length()-1)+",\"adherentId\":999}" )).andExpect(status().isCreated());
        verify(service).add(eq("a@example.test"),any());
        mvc.perform(put("/api/me/recipes/1").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content(BODY)).andExpect(status().isOk());
        verify(service).edit(eq("a"),eq(1L),any());
        mvc.perform(delete("/api/me/recipes/1").with(user("a").roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
        verify(service).delete("a",1L);
        mvc.perform(options("/api/me/recipes/1").header("Origin","http://localhost:5173").header("Access-Control-Request-Method","DELETE"))
            .andExpect(status().isOk());
    }
    @Test void invalidRecipeFieldsAreRejected() throws Exception {
        for(String body:new String[]{"{}",BODY.replace("Recette fictive"," "),BODY.replace("\"portions\":2","\"portions\":0"),
            BODY.replace("\"portions\":2","\"portions\":21"),BODY.replace("140","-1"),BODY.replace("[{\"foodId\":20444,\"grams\":140}]","[]"),
            BODY.substring(0,BODY.length()-1)+",\"instructions\":\""+"x".repeat(3001)+"\"}"}) {
            mvc.perform(post("/api/me/recipes").with(user("a").roles("MEMBER")).with(csrf()).contentType("application/json").content(body)).andExpect(status().isBadRequest());
        }
        verifyNoInteractions(service);
    }
}
