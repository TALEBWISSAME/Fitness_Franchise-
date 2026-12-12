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
@SpringBootTest(properties={"spring.datasource.url=${NUTRITION_TEST_DB_URL}","spring.datasource.username=postgres","spring.datasource.password="})
@AutoConfigureMockMvc
class NutritionPostgresTest {
    @Autowired MockMvc mvc;
    @Autowired AccountStore accounts;
    @Autowired JdbcTemplate jdbc;
    final ObjectMapper mapper=new ObjectMapper();
    private static final String[] ADDED_RECIPES={"smoothie-fraise","cafe-glace","eau-citron-concombre","tartines-banane","wrap-poulet","oeufs-avocat"};
    @Test void sixAdditionalPublicRecipesPersistAsUniquePrivateFavorites() throws Exception {
        String a="nutrition-six-favorites-a@example.test",b="nutrition-six-favorites-b@example.test";
        try {
            accounts.create(a,"Six favoris fictifs A","unused");accounts.create(b,"Six favoris fictifs B","unused");
            var expected=mapper.createArrayNode();
            for(String recipeId:ADDED_RECIPES) {
                expected.add(recipeId);
                String body=mapper.createObjectNode().put("recipeId",recipeId).toString();
                for(int twice=0;twice<2;twice++)
                    mvc.perform(post("/api/me/nutrition/favorites").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body))
                        .andExpect(status().isCreated());
            }
            mvc.perform(get("/api/me/nutrition/favorites").with(user(a).roles("MEMBER"))).andExpect(status().isOk()).andExpect(content().json(expected.toString()));
            mvc.perform(get("/api/me/nutrition/favorites?adherentId="+accounts.findByEmail(a).orElseThrow().id()).with(user(b).roles("MEMBER")))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
            mvc.perform(post("/api/me/nutrition/favorites/remove").with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"recipeId\":\"cafe-glace\"}" )).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/favorites").with(user(a).roles("MEMBER"))).andExpect(content().json(expected.toString()));
            mvc.perform(post("/api/me/nutrition/favorites/remove").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"recipeId\":\"cafe-glace\"}" )).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/favorites").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.length()").value(5));
        } finally { jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b); }
    }
    @Test void additionalRecipeIdsUseTheSameServerPortionCalculationWithoutChangingDishGrams() throws Exception {
        String a="nutrition-six-portions-a@example.test",b="nutrition-six-portions-b@example.test";
        try {
            accounts.create(a,"Six portions fictives A","unused");accounts.create(b,"Six portions fictives B","unused");
            // Actual ingredient weights from the six public recipes; only the accounts/journal entries are fictitious.
            long[][][] ingredients={{{9316,150},{1211,150},{1116,125}},{{14209,100},{1211,150},{14411,50}},
                {{14411,300},{9150,30},{11205,50}},{{18075,80},{9040,100},{16398,20}},
                {{28295,60},{5064,100},{11529,60},{11205,50},{1116,30}},{{1129,100},{9037,100}}};
            var half=new java.math.BigDecimal("0.5");
            var quarter=new java.math.BigDecimal("0.25");
            java.math.BigDecimal originalDay=java.math.BigDecimal.ZERO,firstDish=null;
            long firstId=0;
            for(int index=0;index<ADDED_RECIPES.length;index++) {
                String recipeId=ADDED_RECIPES[index];
                var body=mapper.createObjectNode().put("name","Controle fictif "+recipeId).put("recipeId",recipeId)
                    .put("type","SNACK").put("date","2026-12-07").put("portions",1).put("consumedPortions",half);
                var foods=body.putArray("foods");
                var expected=new java.util.LinkedHashMap<String,java.math.BigDecimal>();
                for(String nutrient:NutritionService.NUTRIENTS)expected.put(nutrient,java.math.BigDecimal.ZERO);
                for(long[] ingredient:ingredients[index]) {
                    foods.addObject().put("foodId",ingredient[0]).put("grams",ingredient[1]).put("calories",99999);
                    var reference=jdbc.queryForMap("SELECT calories,protein,carbs,fat FROM food_catalog WHERE id=?",ingredient[0]);
                    for(String nutrient:NutritionService.NUTRIENTS) {
                        assertThat(reference.get(nutrient)).as(recipeId+" source "+nutrient).isNotNull();
                        var per100=(java.math.BigDecimal)reference.get(nutrient);
                        expected.put(nutrient,expected.get(nutrient).add(per100.multiply(java.math.BigDecimal.valueOf(ingredient[1])).movePointLeft(2)));
                    }
                }
                var response=mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body.toString()))
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.recipeId").value(recipeId)).andExpect(jsonPath("$.type").value("SNACK")).andReturn();
                var result=mapper.readTree(response.getResponse().getContentAsString());
                for(String nutrient:NutritionService.NUTRIENTS) {
                    assertThat(result.get("dishTotals").get(nutrient).get("value").decimalValue()).as(recipeId+" dish "+nutrient).isEqualByComparingTo(expected.get(nutrient));
                    assertThat(result.get("totals").get(nutrient).get("value").decimalValue()).as(recipeId+" consumed "+nutrient).isEqualByComparingTo(expected.get(nutrient).multiply(half));
                }
                originalDay=originalDay.add(expected.get("calories").multiply(half));
                if(firstId==0){firstId=result.get("id").asLong();firstDish=expected.get("calories");}
            }
            var loaded=mvc.perform(get("/api/me/meals?date=2026-12-07").with(user(a).roles("MEMBER"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6)).andExpect(jsonPath("$[0].totals.calories.value").value(firstDish.multiply(half).doubleValue())).andReturn();
            mvc.perform(get("/api/me/meals?date=2026-12-07").with(user(b).roles("MEMBER"))).andExpect(content().json("[]"));
            var meal=(com.fasterxml.jackson.databind.node.ObjectNode)mapper.readTree(loaded.getResponse().getContentAsString()).get(0);
            meal.put("portions",2);
            mvc.perform(put("/api/me/meals/"+firstId).with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totals.calories.value").value(firstDish.multiply(quarter).doubleValue())).andExpect(jsonPath("$.foods[0].grams").value(150));
            mvc.perform(get("/api/me/nutrition/history?end=2026-12-07").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.days[6].totals.calories.value").value(originalDay.subtract(firstDish.multiply(quarter)).doubleValue()));
            mvc.perform(delete("/api/me/meals/"+firstId).with(user(a).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/history?end=2026-12-07").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.days[6].totals.calories.value").value(originalDay.subtract(firstDish.multiply(half)).doubleValue()));
        } finally { jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b); }
    }
    @Test void goalsPersistRemainPrivateAndCanBeDisabled() throws Exception {
        String a="nutrition-goals-a@example.test",b="nutrition-goals-b@example.test";
        try {
            accounts.create(a,"Objectifs fictifs A","unused");accounts.create(b,"Objectifs fictifs B","unused");
            mvc.perform(get("/api/me/nutrition/goals").with(user(a).roles("MEMBER"))).andExpect(status().isOk()).andExpect(jsonPath("$.calories").isEmpty());
            mvc.perform(put("/api/me/nutrition/goals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"calories\":2000.5,\"protein\":100,\"carbs\":null,\"fat\":60}" )).andExpect(status().isOk());
            mvc.perform(get("/api/me/nutrition/goals").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.calories").value(2000.5)).andExpect(jsonPath("$.carbs").isEmpty());
            mvc.perform(get("/api/me/nutrition/goals?adherentId="+accounts.findByEmail(a).orElseThrow().id()).with(user(b).roles("MEMBER")))
                .andExpect(jsonPath("$.calories").isEmpty());
            mvc.perform(put("/api/me/nutrition/goals").with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"calories\":1500}" )).andExpect(status().isOk());
            mvc.perform(post("/api/me/nutrition/goals/reset").with(user(b).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/goals").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.calories").value(2000.5));
            mvc.perform(delete("/api/me/nutrition/goals").with(user(a).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/goals").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.calories").isEmpty());
        } finally { jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b); }
    }
    @Test void favoritesAreUniquePrivateAndPersonalRecipeDeletionCascades() throws Exception {
        String a="nutrition-favorite-a@example.test",b="nutrition-favorite-b@example.test";
        try {
            accounts.create(a,"Favoris fictifs A","unused");accounts.create(b,"Favoris fictifs B","unused");
            String recipeBody="{\"name\":\"Recette favorite fictive\",\"portions\":2,\"foods\":[{\"foodId\":20444,\"grams\":140}]}";
            var response=mvc.perform(post("/api/me/recipes").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(recipeBody))
                .andExpect(status().isCreated()).andReturn();
            long id=mapper.readTree(response.getResponse().getContentAsString()).get("id").asLong();
            for(int i=0;i<2;i++)mvc.perform(post("/api/me/nutrition/favorites").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"recipeId\":\"salade\"}" )).andExpect(status().isCreated());
            mvc.perform(post("/api/me/nutrition/favorites").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"recipeId\":\"personal-"+id+"\"}" )).andExpect(status().isCreated());
            mvc.perform(get("/api/me/nutrition/favorites").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.length()").value(2));
            mvc.perform(get("/api/me/nutrition/favorites").with(user(b).roles("MEMBER"))).andExpect(content().json("[]"));
            mvc.perform(post("/api/me/nutrition/favorites").with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"recipeId\":\"personal-"+id+"\"}" )).andExpect(status().isNotFound());
            mvc.perform(post("/api/me/nutrition/favorites").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"recipeId\":\"unknown-recipe\"}" )).andExpect(status().isBadRequest());
            mvc.perform(post("/api/me/nutrition/favorites/remove").with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"recipeId\":\"salade\"}" )).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/favorites").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$.length()").value(2));
            mvc.perform(delete("/api/me/recipes/"+id).with(user(a).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/favorites").with(user(a).roles("MEMBER"))).andExpect(content().json("[\"salade\"]"));
            mvc.perform(delete("/api/me/nutrition/favorites/salade").with(user(a).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            mvc.perform(get("/api/me/nutrition/favorites").with(user(a).roles("MEMBER"))).andExpect(content().json("[]"));
        } finally { jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b); }
    }
    @Test void sevenDayHistoryUsesConsumedSnapshotsDistinguishesZeroUnknownAndEmptyAndExcludesOtherAccounts() throws Exception {
        String a="nutrition-history-a@example.test",b="nutrition-history-b@example.test";
        try {
            accounts.create(a,"Historique fictif A","unused");accounts.create(b,"Historique fictif B","unused");
            jdbc.update("INSERT INTO food_catalog(id,name,calories,protein,carbs,fat,source,source_url) VALUES(900101,'Zéro fictif',0,0,NULL,0,'Fixture fictive','https://example.test')");
            String rice="{\"name\":\"Riz fictif\",\"type\":\"LUNCH\",\"date\":\"2026-12-07\",\"portions\":2,\"consumedPortions\":1,\"foods\":[{\"foodId\":20444,\"grams\":140}]}";
            mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(rice)).andExpect(status().isCreated());
            mvc.perform(post("/api/me/meals").with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json").content(rice)).andExpect(status().isCreated());
            for(String date:new String[]{"2026-12-07","2026-12-04"})
                mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                    .content("{\"name\":\"Ancien repas fictif\",\"type\":\"LUNCH\",\"date\":\""+date+"\"}" )).andExpect(status().isCreated());
            mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Apport nul fictif\",\"type\":\"LUNCH\",\"date\":\"2026-12-06\",\"foods\":[{\"foodId\":900101,\"grams\":100}]}" )).andExpect(status().isCreated());
            mvc.perform(get("/api/me/nutrition/history?end=2026-12-07").with(user(a).roles("MEMBER")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.start").value("2026-12-01")).andExpect(jsonPath("$.days.length()").value(7))
                .andExpect(jsonPath("$.days[0].mealCount").value(0)).andExpect(jsonPath("$.days[0].totals.calories.value").isEmpty())
                .andExpect(jsonPath("$.days[3].mealCount").value(1)).andExpect(jsonPath("$.days[3].totals.calories.value").isEmpty())
                .andExpect(jsonPath("$.days[5].totals.calories.value").value(0)).andExpect(jsonPath("$.days[5].totals.carbs.value").isEmpty())
                .andExpect(jsonPath("$.days[6].totals.calories.value").value(255.5)).andExpect(jsonPath("$.days[6].totals.calories.partial").value(true))
                .andExpect(jsonPath("$.daysWithMeals").value(3)).andExpect(jsonPath("$.averageSampleDays.calories").value(2))
                .andExpect(jsonPath("$.average.calories.value").value(127.75)).andExpect(jsonPath("$.average.calories.partial").value(true));
            mvc.perform(get("/api/me/nutrition/history?end=2026-12-07").with(user(b).roles("MEMBER"))).andExpect(jsonPath("$.days[6].mealCount").value(1));
        } finally { jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b);jdbc.update("DELETE FROM food_catalog WHERE id=900101"); }
    }
    @Test void metadataIsOptionalValidatedAndRetainedAfterReload() throws Exception {
        String a="nutrition-metadata-a@example.test";
        try {
            accounts.create(a,"Métadonnées fictives","unused");
            String base="{\"name\":\"Recette fictive\",\"portions\":2,\"foods\":[{\"foodId\":20444,\"grams\":140}]";
            mvc.perform(post("/api/me/recipes").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content(base+",\"description\":\"Un bol fictif\",\"category\":\"DINNER\",\"minutes\":20}" )).andExpect(status().isCreated());
            mvc.perform(get("/api/me/recipes").with(user(a).roles("MEMBER"))).andExpect(jsonPath("$[0].description").value("Un bol fictif"))
                .andExpect(jsonPath("$[0].category").value("DINNER")).andExpect(jsonPath("$[0].minutes").value(20));
            for(String extra:new String[]{",\"description\":\""+"x".repeat(501)+"\"}",",\"category\":\"MAIN\"}",",\"minutes\":0}",",\"minutes\":1441}",",\"minutes\":2.5}"})
                mvc.perform(post("/api/me/recipes").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(base+extra)).andExpect(status().isBadRequest());
        } finally { jdbc.update("DELETE FROM adherents WHERE email=?",a); }
    }
}
