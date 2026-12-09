package com.fitnessfranchise.backend.training;

import com.fitnessfranchise.backend.auth.Role;
import com.fitnessfranchise.backend.config.WebConfig;
import com.fitnessfranchise.backend.training.TrainingModels.Context;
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

@WebMvcTest(TrainingController.class)
@Import(WebConfig.class)
class TrainingApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean TrainingService service;
    private static final String PROGRAM = """
        {"memberId":2,"title":"Force","scheduledDate":"2026-11-19","exercises":[
        {"name":"Squat","sets":3,"repetitions":10,"weightKg":20}]}
        """;
    @Test void anonymousAndMissingCsrfAreRejected() throws Exception {
        mvc.perform(get("/api/training/context")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/training/programs")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/training/programs").with(csrf()).contentType("application/json").content(PROGRAM)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/training/programs").with(user("coach").roles("COACH")).contentType("application/json").content(PROGRAM)).andExpect(status().isForbidden());
        mvc.perform(put("/api/training/exercises/1/result").with(user("member").roles("MEMBER")).contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
    @Test void trainingRoutesAreRestrictedToTheirRoles() throws Exception {
        mvc.perform(get("/api/training/context").with(user("admin").roles("ADMIN")))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/training/programs").with(user("member").roles("MEMBER")).with(csrf())
            .contentType("application/json").content(PROGRAM)).andExpect(status().isForbidden());
        mvc.perform(put("/api/training/exercises/1/result").with(user("coach").roles("COACH")).with(csrf())
            .contentType("application/json").content("{}")).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
    @Test void membersAndCoachesCanReadTheirTrainingRoutes() throws Exception {
        when(service.context("coach@example.test")).thenReturn(new Context(Role.COACH, java.util.List.of()));
        when(service.programs("coach@example.test")).thenReturn(java.util.List.of());
        when(service.context("member@example.test")).thenReturn(new Context(Role.MEMBER, java.util.List.of()));
        when(service.programs("member@example.test")).thenReturn(java.util.List.of());

        mvc.perform(get("/api/training/context").with(user("coach@example.test").roles("COACH")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("COACH"));
        mvc.perform(get("/api/training/programs").with(user("coach@example.test").roles("COACH")))
            .andExpect(status().isOk());
        mvc.perform(get("/api/training/context").with(user("member@example.test").roles("MEMBER")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("MEMBER"));
        mvc.perform(get("/api/training/programs").with(user("member@example.test").roles("MEMBER")))
            .andExpect(status().isOk());
    }
    @Test void creationUsesSessionAndIgnoresSpoofedCoach() throws Exception {
        when(service.create(eq("coach@example.test"), any())).thenReturn(7L);
        mvc.perform(post("/api/training/programs").with(user("coach@example.test").roles("COACH")).with(csrf()).contentType("application/json")
            .content(PROGRAM.replace("\"memberId\":2", "\"memberId\":2,\"coachId\":999")))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(7));
        verify(service).create(eq("coach@example.test"), any());
    }
    @Test void invalidNestedExercisesAreRejected() throws Exception {
        for (String body : new String[] { PROGRAM.replace("\"sets\":3", "\"sets\":0"),
            PROGRAM.replace("\"sets\":3", "\"sets\":3.5"),
            PROGRAM.replace("\"weightKg\":20", "\"weightKg\":-1"),
            PROGRAM.replace("\"weightKg\":20", "\"weightKg\":1001"),
            PROGRAM.replace("\"weightKg\":20", "\"weightKg\":20.001"),
            PROGRAM.replace("\"name\":\"Squat\"", "\"name\":\" \""),
            "{\"memberId\":2,\"title\":\"X\",\"scheduledDate\":\"2026-11-19\",\"exercises\":[]}",
            "{\"memberId\":2,\"title\":\"X\",\"scheduledDate\":\"2026-11-19\",\"exercises\":[null]}" }) {
            mvc.perform(post("/api/training/programs").with(user("coach").roles("COACH")).with(csrf()).contentType("application/json").content(body)).andExpect(status().isBadRequest());
        }
        verifyNoInteractions(service);
    }
    @Test void resultRequiresCompletionAndDateAndUsesSessionIdentity() throws Exception {
        mvc.perform(put("/api/training/exercises/1/result").with(user("member").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content("{\"sets\":3,\"repetitions\":10,\"weightKg\":20}"))
            .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
        mvc.perform(put("/api/training/exercises/1/result").with(user("member").roles("MEMBER")).with(csrf()).contentType("application/json")
            .content("{\"memberId\":999,\"completed\":true,\"sets\":3,\"repetitions\":10,\"weightKg\":20,\"performedDate\":\"2026-11-01\"}"))
            .andExpect(status().isNoContent());
        verify(service).saveResult(eq("member"),eq(1L),any());
    }
    @Test void reactCanPreflightResultWrite() throws Exception {
        mvc.perform(options("/api/training/exercises/1/result").header("Origin","http://localhost:5173")
            .header("Access-Control-Request-Method","PUT").header("Access-Control-Request-Headers","content-type,x-csrf-token"))
            .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Credentials","true"));
    }
}
