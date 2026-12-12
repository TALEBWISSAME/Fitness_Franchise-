package com.fitnessfranchise.backend.nutrition;

import com.fitnessfranchise.backend.auth.AccountStore;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.test.web.servlet.MockMvc;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@EnabledIfEnvironmentVariable(named="NUTRITION_TEST_DB_URL", matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={"spring.datasource.url=${NUTRITION_TEST_DB_URL}", "spring.datasource.username=postgres", "spring.datasource.password=", "spring.jpa.show-sql=false"})
@AutoConfigureMockMvc
class MealPostgresTest {
    @Autowired MockMvc mvc;
    @Autowired AccountStore accounts;
    @Autowired JdbcTemplate jdbc;
    @Test void consumedPortionsAreCalculatedServerSidePersistAndRemainPrivate() throws Exception {
        String a="portion-ratio-a@example.test",b="portion-ratio-b@example.test";
        try {
            accounts.create(a,"Compte fictif portions A","unused");accounts.create(b,"Compte fictif portions B","unused");
            String body="""
                {"name":"Plat fictif 579","type":"LUNCH","date":"2026-11-08","portions":2,"consumedPortions":1,"recipeId":"riz-courgette",
                 "foods":[{"foodId":20444,"grams":140},{"foodId":11477,"grams":400}]}
                """;
            var response=mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.dishTotals.calories.value").value(579))
                .andExpect(jsonPath("$.totals.calories.value").value(289.5)).andExpect(jsonPath("$.consumedPortions").value(1))
                .andExpect(jsonPath("$.recipeId").value("riz-courgette")).andReturn();
            long id=new com.fasterxml.jackson.databind.ObjectMapper().readTree(response.getResponse().getContentAsString()).get("id").asLong();
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(a).roles("MEMBER")))
                .andExpect(jsonPath("$[0].totals.calories.value").value(289.5)).andExpect(jsonPath("$[0].foods[0].grams").value(140))
                .andExpect(jsonPath("$[0].recipeId").value("riz-courgette"));
            mvc.perform(put("/api/me/meals/"+id).with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json").content(body)).andExpect(status().isNotFound());
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(b).roles("MEMBER"))).andExpect(content().json("[]"));
            mvc.perform(put("/api/me/meals/"+id).with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body.replace("\"consumedPortions\":1","\"consumedPortions\":2")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totals.calories.value").value(579))
                .andExpect(jsonPath("$.recipeId").value("riz-courgette"));
            mvc.perform(put("/api/me/meals/"+id).with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body.replace("\"consumedPortions\":1","\"consumedPortions\":3")))
                .andExpect(status().isBadRequest());
            var independent=new JdbcTemplate(new DriverManagerDataSource(System.getenv("NUTRITION_TEST_DB_URL"),"postgres",""));
            assertThat(independent.queryForObject("SELECT consumed_portions FROM meals WHERE id=?",java.math.BigDecimal.class,id)).isEqualByComparingTo("2");
            // A migrated legacy dish remains fully consumed after a name-only edit.
            Long legacy=jdbc.queryForObject("INSERT INTO meals(adherent_id,name,meal_type,meal_date,portions,consumed_portions,foods) SELECT id,'Ancien fictif','LUNCH','2026-11-09',2,2,'[{\"name\":\"Ancien aliment\",\"grams\":100,\"calories\":579}]'::jsonb FROM adherents WHERE email=? RETURNING id",Long.class,a);
            mvc.perform(get("/api/me/meals?date=2026-11-09").with(user(a).roles("MEMBER")))
                .andExpect(jsonPath("$[0].totals.calories.value").value(579));
            mvc.perform(put("/api/me/meals/"+legacy).with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Ancien renommé\",\"type\":\"LUNCH\",\"date\":\"2026-11-09\",\"portions\":2,\"consumedPortions\":2,\"foods\":[{\"snapshotId\":\"legacy-0\",\"grams\":100}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totals.calories.value").value(579));
        } finally {jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b);}
    }
    @Test void catalogIsAuthoritativeAndHistoricalReferencesSurviveCatalogUpdates() throws Exception {
        String email="catalog-snapshot@example.test";
        try {
            accounts.create(email,"Compte fictif catalogue","unused");
            jdbc.update("INSERT INTO food_catalog(id,name,calories,protein,carbs,fat,source,source_url) VALUES (900001,'Fixture fictive',120,NULL,0,1,'Fixture fictive de test','https://example.test')");
            var saved=mvc.perform(post("/api/me/meals").with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Repas fictif\",\"type\":\"LUNCH\",\"date\":\"2026-11-08\",\"foods\":[{\"foodId\":900001,\"grams\":150,\"calories\":999}]}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.totals.calories.value").value(180))
                .andExpect(jsonPath("$.foods[0].calories").value(120)).andExpect(jsonPath("$.totals.protein.value").isEmpty())
                .andExpect(jsonPath("$.totals.carbs.value").value(0)).andReturn();
            var tree=new com.fasterxml.jackson.databind.ObjectMapper().readTree(saved.getResponse().getContentAsString());
            long id=tree.get("id").asLong();String snapshot=tree.get("foods").get(0).get("snapshotId").asText();
            jdbc.update("UPDATE food_catalog SET calories=200 WHERE id=900001");
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(email).roles("MEMBER")))
                .andExpect(jsonPath("$[0].totals.calories.value").value(180));
            mvc.perform(put("/api/me/meals/"+id).with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Repas modifié\",\"type\":\"LUNCH\",\"date\":\"2026-11-08\",\"foods\":[{\"foodId\":900001,\"snapshotId\":\""+snapshot+"\",\"grams\":100,\"calories\":999}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totals.calories.value").value(120));
            mvc.perform(post("/api/me/meals").with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Invalide\",\"type\":\"LUNCH\",\"date\":\"2026-11-08\",\"foods\":[{\"name\":\"Arbitraire\",\"grams\":100,\"calories\":999}]}"))
                .andExpect(status().isBadRequest());
            mvc.perform(post("/api/me/meals").with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Riz cru\",\"type\":\"LUNCH\",\"date\":\"2026-11-09\",\"foods\":[{\"foodId\":20444,\"grams\":70}]}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.totals.calories.value").value(255.5));
            mvc.perform(post("/api/me/meals").with(user(email).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Riz cuit\",\"type\":\"LUNCH\",\"date\":\"2026-11-09\",\"foods\":[{\"foodId\":20445,\"grams\":140}]}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.totals.calories.value").value(182));
        } finally { jdbc.update("DELETE FROM adherents WHERE email=?",email);jdbc.update("DELETE FROM food_catalog WHERE id=900001"); }
    }
    @Test void foodSnapshotsPersistAndOnlyOwnerCanEditOrDeleteIncludingLegacyMeals() throws Exception {
        String a="nutrition-compose-a@example.test",b="nutrition-compose-b@example.test";
        try {
            var owner=accounts.create(a,"Composition fictive A","unused");
            accounts.create(b,"Composition fictive B","unused");
            Long id=jdbc.queryForObject("INSERT INTO meals(adherent_id,name,meal_type,meal_date) VALUES (?, 'Ancien repas fictif','LUNCH','2026-11-08') RETURNING id",Long.class,owner.id());
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(a).roles("MEMBER")))
                .andExpect(jsonPath("$[0].foods").isEmpty()).andExpect(jsonPath("$[0].portions").value(1));
            jdbc.update("UPDATE meals SET foods='[{\"name\":\"Aliment fictif\",\"grams\":100,\"calories\":120,\"protein\":10,\"carbs\":null,\"fat\":0}]'::jsonb WHERE id=?",id);
            String body="""
                {"name":"Repas composé fictif","type":"DINNER","date":"2026-11-08","portions":2,
                 "foods":[{"snapshotId":"legacy-0","grams":150}]}
                """;
            mvc.perform(put("/api/me/meals/"+id).with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json").content(body)).andExpect(status().isNotFound());
            mvc.perform(delete("/api/me/meals/"+id).with(user(b).roles("MEMBER")).with(csrf())).andExpect(status().isNotFound());
            mvc.perform(put("/api/me/meals/"+id).with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.foods[0].grams").value(150));
            var fresh=new JdbcTemplate(new DriverManagerDataSource(System.getenv("NUTRITION_TEST_DB_URL"),"postgres",""));
            assertThat(fresh.queryForObject("SELECT foods->0->>'calories' FROM meals WHERE id=?",String.class,id)).isEqualTo("120");
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(a).roles("MEMBER")))
                .andExpect(jsonPath("$[0].portions").value(2)).andExpect(jsonPath("$[0].foods[0].protein").value(10))
                .andExpect(jsonPath("$[0].foods[0].carbs").isEmpty()).andExpect(jsonPath("$[0].foods[0].fat").value(0));
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(b).roles("MEMBER"))).andExpect(content().json("[]"));
            mvc.perform(delete("/api/me/meals/"+id).with(user(a).roles("MEMBER")).with(csrf())).andExpect(status().isNoContent());
            assertThat(fresh.queryForObject("SELECT count(*) FROM meals WHERE id=?",Long.class,id)).isZero();
        } finally { jdbc.update("DELETE FROM adherents WHERE email IN (?,?)",a,b); }
    }
    @Test void mealsAreCommittedDateFilteredAndPrivateEvenWithForeignOwnerParameters() throws Exception {
        String a="nutrition-api-a@example.test", b="nutrition-api-b@example.test";
        try {
            var owner = accounts.create(a,"Fictif nutrition A","unused-test-hash");
            var other = accounts.create(b,"Fictif nutrition B","unused-test-hash");
            mvc.perform(post("/api/me/meals").with(user(a).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\" Repas fictif A \",\"type\":\"LUNCH\",\"date\":\"2026-11-08\",\"adherentId\":"+other.id()+"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.name").value("Repas fictif A"));
            var independent = new JdbcTemplate(new DriverManagerDataSource(System.getenv("NUTRITION_TEST_DB_URL"),"postgres",""));
            assertThat(independent.queryForObject("SELECT count(*) FROM meals WHERE adherent_id=?", Long.class, owner.id())).isEqualTo(1);
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(a).roles("MEMBER")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Repas fictif A"));
            mvc.perform(get("/api/me/meals?date=2026-11-09").with(user(a).roles("MEMBER")))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
            mvc.perform(get("/api/me/meals?date=2026-11-08&adherentId="+owner.id()).with(user(b).roles("MEMBER")))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
            mvc.perform(post("/api/me/meals").with(user(b).roles("MEMBER")).with(csrf()).contentType("application/json")
                .content("{\"name\":\"Repas fictif B\",\"type\":\"SNACK\",\"date\":\"2026-11-08\"}"))
                .andExpect(status().isCreated());
            mvc.perform(get("/api/me/meals?date=2026-11-08").with(user(a).roles("MEMBER")))
                .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].name").value("Repas fictif A"));
        } finally { jdbc.update("DELETE FROM adherents WHERE email IN (?,?)", a,b); }
    }
}
