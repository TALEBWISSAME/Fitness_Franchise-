package com.fitnessfranchise.backend.nutrition;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@EnabledIfEnvironmentVariable(named="NUTRITION_TEST_DB_URL",matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={"spring.datasource.url=${NUTRITION_TEST_DB_URL}","spring.datasource.username=postgres","spring.datasource.password=","spring.jpa.show-sql=false"})
@AutoConfigureMockMvc
class PersonalRecipePostgresTest {
    @Autowired MockMvc mvc;
    @Autowired AccountStore accounts;
    @Autowired JdbcTemplate jdbc;
    private final ObjectMapper mapper=new ObjectMapper();
    @Test void uploadedPhotosArePrivateAndMealPhotoSurvivesRecipeReplacementAndDeletion() throws Exception {
        String a="recipe-photo-a@example.test",b="recipe-photo-b@example.test";
        try {
            accounts.create(a,"Photo fictive A","unused");accounts.create(b,"Photo fictive B","unused");
            var created=mvc.perform(post("/api/me/recipes").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Recette photo fictive\",\"portions\":2,\"foods\":[{\"foodId\":20444,\"grams\":140}]}"))
                .andExpect(status().isCreated()).andReturn();
            var recipe=mapper.readTree(created.getResponse().getContentAsString());long id=recipe.get("id").asLong();
            mvc.perform(get("/api/me/recipes/"+id+"/photo").with(user(a).roles("MEMBER"))).andExpect(status().isNotFound());
            var output=new java.io.ByteArrayOutputStream();
            javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(1200,600,java.awt.image.BufferedImage.TYPE_INT_RGB),"png",output);
            var file=new org.springframework.mock.web.MockMultipartFile("photo","fictif.png","image/png",output.toByteArray());
            mvc.perform(multipart("/api/me/recipes/"+id+"/photo").file(file).with(user(b).roles("MEMBER")).with(csrf())).andExpect(status().isNotFound());
            mvc.perform(multipart("/api/me/recipes/"+id+"/photo").file(file).with(user(a).roles("MEMBER")).with(csrf()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.photoVersion").value(1));
            var image=mvc.perform(get("/api/me/recipes/"+id+"/photo").with(user(a).roles("MEMBER"))).andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg")).andExpect(header().string("Cache-Control","private, no-store")).andReturn().getResponse().getContentAsByteArray();
            mvc.perform(get("/api/me/recipes/"+id+"/photo").with(user(b).roles("MEMBER"))).andExpect(status().isNotFound());
            mvc.perform(get("/api/me/recipes").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$[0].photoVersion").value(1));
            var meal=mapper.createObjectNode().put("name","Repas photo fictif").put("type","LUNCH").put("date","2026-11-09")
                .put("portions",2).put("consumedPortions",1).put("recipeId","personal-"+id);meal.set("foods",recipe.get("foods"));
            var saved=mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal.toString()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.hasPhoto").value(true)).andExpect(jsonPath("$.totals.calories.value").value(255.5)).andReturn();
            long mealId=mapper.readTree(saved.getResponse().getContentAsString()).get("id").asLong();
            mvc.perform(get("/api/me/meals/"+mealId+"/photo").with(user(b).roles("MEMBER"))).andExpect(status().isNotFound());
            mvc.perform(multipart("/api/me/recipes/"+id+"/photo").file(file).with(user(a).roles("MEMBER")).with(csrf()))
                .andExpect(jsonPath("$.photoVersion").value(2));
            mvc.perform(delete("/api/me/recipes/"+id).with(user(a).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/meals/"+mealId+"/photo").with(user(a).roles("MEMBER"))).andExpect(status().isOk()).andExpect(content().bytes(image));
            mvc.perform(get("/api/me/meals?date=2026-11-09").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$[0].hasPhoto").value(true))
                .andExpect(jsonPath("$[0].totals.calories.value").value(255.5));
        } finally {jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b);}
    }
    @Test void privateRecipeCanBeSavedEditedAndReusedWithoutChangingOldMeals() throws Exception {
        String a="personal-recipe-a@example.test",b="personal-recipe-b@example.test";
        try {
            accounts.create(a,"Recette fictive A","unused");accounts.create(b,"Recette fictive B","unused");
            String body="""
                {"name":"Recette fictive 579","portions":2,"instructions":"Mélanger.",
                 "foods":[{"foodId":20444,"grams":140,"calories":999},{"foodId":11477,"grams":400}]}
                """;
            var created=mvc.perform(post("/api/me/recipes").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.totals.calories.value").value(579))
                .andExpect(jsonPath("$.perPortion.calories.value").value(289.5)).andReturn();
            var recipe=mapper.readTree(created.getResponse().getContentAsString());long id=recipe.get("id").asLong();
            assertThat(jdbc.queryForObject("SELECT count(*) FROM meals m JOIN adherents a ON a.id=m.adherent_id WHERE a.email=?",Integer.class,a)).isZero();
            mvc.perform(get("/api/me/recipes").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$[0].name").value("Recette fictive 579"));
            mvc.perform(get("/api/me/recipes").with(user(b).roles("MEMBER"))).andExpect(content().json("[]"));
            mvc.perform(put("/api/me/recipes/"+id).with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json").content(body)).andExpect(status().isNotFound());
            mvc.perform(delete("/api/me/recipes/"+id).with(user(b).roles("MEMBER")).with(csrf())).andExpect(status().isNotFound());
            var meal=mapper.createObjectNode().put("name","Repas fictif de recette").put("type","LUNCH").put("date","2026-11-09")
                .put("portions",2).put("consumedPortions",1).put("recipeId","personal-"+id);
            meal.set("foods",recipe.get("foods"));
            mvc.perform(post("/api/me/meals").with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal.toString())).andExpect(status().isNotFound());
            mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal.toString()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.totals.calories.value").value(289.5));
            mvc.perform(put("/api/me/recipes/"+id).with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body.replace("140","70")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totals.calories.value").value(323.5));
            mvc.perform(delete("/api/me/recipes/"+id).with(user(a).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/meals?date=2026-11-09").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$[0].totals.calories.value").value(289.5));
        } finally {jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b);}
    }
    @Test void recipeAndJournalKeepAuthoritativeSnapshotsWhenCatalogChangesAndPreserveUnknownAndZero() throws Exception {
        String email="personal-recipe-snapshot@example.test";
        try {
            accounts.create(email,"Recette instantané fictif","unused");
            jdbc.update("INSERT INTO food_catalog(id,name,calories,protein,carbs,fat,source,source_url) VALUES (900002,'Aliment fictif recette',120,NULL,0,1,'Fixture fictive','https://example.test')");
            var response=mvc.perform(post("/api/me/recipes").with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Instantané fictif\",\"portions\":2,\"foods\":[{\"foodId\":900002,\"grams\":150,\"calories\":999}]}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.perPortion.calories.value").value(90))
                .andExpect(jsonPath("$.perPortion.protein.value").isEmpty()).andExpect(jsonPath("$.perPortion.carbs.value").value(0)).andReturn();
            var recipe=mapper.readTree(response.getResponse().getContentAsString());
            jdbc.update("UPDATE food_catalog SET calories=200 WHERE id=900002");
            mvc.perform(get("/api/me/recipes").with(user(email).roles("MEMBER"))).andExpect(jsonPath("$[0].totals.calories.value").value(180));
            var meal=mapper.createObjectNode().put("name","Copie fictive").put("type","LUNCH").put("date","2026-11-09").put("portions",2)
                .put("consumedPortions",1).put("recipeId","personal-"+recipe.get("id").asLong());
            meal.set("foods",recipe.get("foods"));
            mvc.perform(post("/api/me/meals").with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal.toString()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.totals.calories.value").value(90)).andExpect(jsonPath("$.foods[0].calories").value(120));
        } finally {jdbc.update("DELETE FROM adherents WHERE email=?",email);jdbc.update("DELETE FROM food_catalog WHERE id=900002");}
    }
}
