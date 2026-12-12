package com.fitnessfranchise.backend.nutrition;

import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import com.fasterxml.jackson.databind.ObjectMapper;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@EnabledIfEnvironmentVariable(named="NUTRITION_TEST_DB_URL",matches="jdbc:postgresql://localhost:55433/health_test")
@SpringBootTest(properties={"spring.datasource.url=${NUTRITION_TEST_DB_URL}","spring.datasource.username=postgres","spring.datasource.password=","spring.jpa.show-sql=false"})
@AutoConfigureMockMvc
class NutritionRolePostgresTest {
 @Autowired JdbcTemplate db;@Autowired MockMvc mvc;@Autowired ObjectMapper json;
 long a,b,c,d,admin;String ae,be,ce,de,admine;
 @BeforeEach void fixture(){String suffix=UUID.randomUUID().toString();ae="nutrition-role-a-"+suffix+"@example.test";be="nutrition-role-b-"+suffix+"@example.test";ce="nutrition-role-c-"+suffix+"@example.test";de="nutrition-role-d-"+suffix+"@example.test";admine="nutrition-role-admin-"+suffix+"@example.test";a=create(ae,"MEMBER");b=create(be,"MEMBER");c=create(ce,"COACH");d=create(de,"COACH");admin=create(admine,"ADMIN");db.update("INSERT INTO coach_assignments(member_id,coach_id) VALUES (?,?)",a,c);}
 long create(String email,String role){return db.queryForObject("INSERT INTO adherents(email,display_name,password_hash,role) VALUES (?,'Nutrition rôle fictif','unused',?) RETURNING id",Long.class,email,role);}
 @AfterEach void cleanup(){db.update("DELETE FROM coach_assignments WHERE member_id IN (?,?)",a,b);db.update("DELETE FROM adherents WHERE id IN (?,?,?,?,?)",a,b,c,d,admin);}
 String today(){return LocalDate.now(ZoneId.of("Europe/Paris")).toString();}
 String meal(){return "{\"name\":\"Repas privé fictif\",\"type\":\"LUNCH\",\"date\":\""+today()+"\",\"portions\":1,\"consumedPortions\":1,\"foods\":[{\"foodId\":20444,\"grams\":70}]}";}
 @Test void personalRoutesRejectCoachAndAdminIncludingSpoofedAuthorities()throws Exception{
  for(String email:List.of(ce,admine)){
   var actualRole=email.equals(ce)?"COACH":"ADMIN";
   for(String path:List.of("/api/me/meals?date="+today(),"/api/me/recipes","/api/me/nutrition/goals","/api/me/nutrition/history?end="+today(),"/api/me/nutrition/favorites","/api/me/recipes/1/photo","/api/me/meals/1/photo"))mvc.perform(get(path).with(user(email).roles("MEMBER"))).andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401,403));
    mvc.perform(post("/api/me/meals").with(user(email).roles(actualRole)).with(csrf()).contentType("application/json").content(meal())).andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401,403));
    mvc.perform(put("/api/me/nutrition/goals").with(user(email).roles(actualRole)).with(csrf()).contentType("application/json").content("{\"calories\":2000}")).andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401,403));
    mvc.perform(post("/api/me/nutrition/favorites").with(user(email).roles(actualRole)).with(csrf()).contentType("application/json").content("{\"recipeId\":\"porridge\"}")).andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401,403));
    mvc.perform(post("/api/me/recipes").with(user(email).roles(actualRole)).with(csrf()).contentType("application/json").content("{\"name\":\"Privée\",\"portions\":1,\"foods\":[{\"foodId\":20444,\"grams\":70}],\"instructions\":\"Cuire\"}")).andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401,403));
  }
  mvc.perform(get("/api/me/meals?date="+today())).andExpect(status().isUnauthorized());
  mvc.perform(post("/api/me/meals").with(user(ae).roles("MEMBER")).contentType("application/json").content(meal())).andExpect(status().isForbidden());
 }
 @Test void memberDataRemainsPrivateAndCoachUsesOnlyFilteredSharingRoute()throws Exception{
  mvc.perform(post("/api/me/meals").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal())).andExpect(status().isCreated());
  mvc.perform(put("/api/me/nutrition/goals").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"calories\":2000,\"protein\":100}")).andExpect(status().isOk());
  for(String field:List.of("calories","goals"))mvc.perform(put("/api/me/health/sharing/nutrition/"+field).with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content("{\"expectedCoachId\":"+c+",\"shared\":true}")).andExpect(status().isOk());
  var response=mvc.perform(get("/api/coach/health/members/"+a).with(user(ce).roles("COACH"))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();var record=json.readTree(response);assertThat(record.get("nutrition").size()).isEqualTo(1);assertThat(record.get("nutrition").get(0).get("totals").properties().stream().map(Map.Entry::getKey).toList()).containsExactly("calories");assertThat(record.get("goals").has("protein")).isFalse();assertThat(response).doesNotContain("Repas privé fictif","foods","recipeId");
   mvc.perform(get("/api/me/meals?date="+today()).with(user(ce).roles("COACH"))).andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401,403));mvc.perform(get("/api/coach/health/members/"+a).with(user(de).roles("COACH"))).andExpect(status().isNotFound());mvc.perform(get("/api/coach/health/members/"+a).with(user(admine).roles("ADMIN"))).andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401,403));
 }
 @Test void memberCannotReadOrModifyAnotherMembersMeal()throws Exception{
  var response=mvc.perform(post("/api/me/meals").with(user(ae).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal())).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();long id=json.readTree(response).get("id").asLong();
  mvc.perform(get("/api/me/meals?date="+today()+"&adherentId="+a).with(user(be).roles("MEMBER"))).andExpect(status().isOk()).andExpect(content().json("[]"));mvc.perform(put("/api/me/meals/"+id).with(user(be).roles("MEMBER")).with(csrf()).contentType("application/json").content(meal())).andExpect(status().isNotFound());mvc.perform(delete("/api/me/meals/"+id).with(user(be).roles("MEMBER")).with(csrf())).andExpect(status().isNotFound());mvc.perform(get("/api/me/meals?date="+today()).with(user(ae).roles("MEMBER"))).andExpect(jsonPath("$[0].name").value("Repas privé fictif"));
 }
}
