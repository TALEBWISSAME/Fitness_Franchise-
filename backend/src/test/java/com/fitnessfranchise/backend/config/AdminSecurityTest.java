package com.fitnessfranchise.backend.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AdminSecurityTest.SecurityProbe.class)
@Import({WebConfig.class, AdminSecurityTest.SecurityProbe.class})
class AdminSecurityTest {
    @Autowired MockMvc mvc;

    // These endpoints exist only in the MVC test context, never in production.
    @RestController
    static class SecurityProbe {
        @RequestMapping({"/api/admin", "/api/admin/", "/api/admin/probe", "/api/admin/nested/probe",
                "/api/activities", "/api/activities/dashboard", "/api/me/activity-summary",
                "/api/me/activity-trend", "/api/me/weekly-goal", "/api/equipments", "/api/me",
                "/api/admin/coach-assignments", "/api/admin/equipments", "/api/coach/probe", "/api/members/1"})
        String probe() { return "OK"; }
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/admin", "/api/admin/", "/api/admin/probe", "/api/admin/nested/probe",
            "/api/admin/coach-assignments", "/api/admin/equipments"})
    void adminCanAccessEntireNamespace(String path) throws Exception {
        mvc.perform(get(path).with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk()).andExpect(content().string("OK"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH"})
    void otherRolesAreForbidden(String role) throws Exception {
        for (String path : new String[]{"/api/admin", "/api/admin/", "/api/admin/probe",
                "/api/admin/nested/probe", "/api/admin/coach-assignments", "/api/admin/equipments"}) {
            mvc.perform(get(path).with(user("account").roles(role)))
                    .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("FORBIDDEN"));
            mvc.perform(post(path).with(user("account").roles(role)).with(csrf()))
                    .andExpect(status().isForbidden());
        }
    }

    @Test void anonymousUsersAreUnauthorized() throws Exception {
        mvc.perform(get("/api/admin/probe"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("UNAUTHENTICATED"));
        mvc.perform(post("/api/admin/probe").with(csrf())).andExpect(status().isUnauthorized());
    }

    @Test void adminWritesStillRequireCsrf() throws Exception {
        mvc.perform(post("/api/admin/probe").with(user("admin").roles("ADMIN")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/probe").with(user("admin").roles("ADMIN")).with(csrf()))
                .andExpect(status().isOk());
        mvc.perform(put("/api/admin/probe").with(user("admin").roles("ADMIN")).with(csrf()))
                .andExpect(status().isOk());
        mvc.perform(delete("/api/admin/probe").with(user("admin").roles("ADMIN")).with(csrf()))
                .andExpect(status().isOk());
    }

    @Test void coachNamespaceRequiresCoachRole() throws Exception {
        mvc.perform(get("/api/coach/probe")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/coach/probe").with(user("coach").roles("COACH")))
                .andExpect(status().isOk()).andExpect(content().string("OK"));
        for (String role : new String[]{"MEMBER", "ADMIN"}) {
            mvc.perform(get("/api/coach/probe").with(user("account").roles(role)))
                    .andExpect(status().isForbidden());
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH", "ADMIN"})
    void knownRolesCanUseSharedEndpoints(String role) throws Exception {
        for (String path : new String[]{"/api/equipments", "/api/me"}) {
            mvc.perform(get(path).with(user("account").roles(role))).andExpect(status().isOk());
        }
        mvc.perform(put("/api/me").with(user("account").roles(role)).with(csrf()))
                .andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH", "ADMIN"})
    void memberEndpointsRequireMemberRole(String role) throws Exception {
        int expected = role.equals("MEMBER") ? 200 : 403;
        var account = user("account").roles(role);
        for (String path : new String[]{"/api/activities", "/api/activities/dashboard",
                "/api/me/activity-summary", "/api/me/activity-trend", "/api/me/weekly-goal"}) {
            mvc.perform(get(path).with(account)).andExpect(status().is(expected));
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/activities").with(account).with(csrf())).andExpect(status().is(expected));
        mvc.perform(put("/api/me/weekly-goal").with(account).with(csrf())).andExpect(status().is(expected));
    }

    @ParameterizedTest
    @ValueSource(strings = {"MEMBER", "COACH", "ADMIN", "UNKNOWN"})
    void unlistedEndpointsAreDenied(String role) throws Exception {
        for (String path : new String[]{"/api/members/1"}) {
            mvc.perform(get(path).with(user("account").roles(role))).andExpect(status().isForbidden());
        }
    }

    @Test void sharedEndpointsRequireKnownRoleAndProfileWritesRequireCsrf() throws Exception {
        for (String path : new String[]{"/api/me", "/api/equipments"}) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
            mvc.perform(get(path).with(user("account").roles("UNKNOWN"))).andExpect(status().isForbidden());
        }
        mvc.perform(put("/api/me").with(user("coach").roles("COACH"))).andExpect(status().isForbidden());
        mvc.perform(put("/api/me").with(user("admin").roles("ADMIN")).with(csrf().useInvalidToken()))
                .andExpect(status().isForbidden());
    }
}
