package com.fitnessfranchise.backend.auth;

import com.fitnessfranchise.backend.config.WebConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = PasswordResetController.class)
@Import(WebConfig.class)
class PasswordResetControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean PasswordResetService reset;

    @Test void requestAlwaysReturnsSameAcceptedResponseAndRequiresCsrf() throws Exception {
        mvc.perform(post("/api/auth/password-reset/request").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"member@example.test\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/auth/password-reset/request").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"member@example.test\"}"))
                .andExpect(status().isAccepted())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(content().json("{\"accepted\":true}"));
        verify(reset).request("member@example.test");

        mvc.perform(post("/api/auth/password-reset/request").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isAccepted()).andExpect(content().json("{\"accepted\":true}"));
        verify(reset, never()).request(null);
    }

    @Test void pendingTokenShowsNoStorePasswordFormWithCsrf() throws Exception {
        when(reset.isPending("one-time-token")).thenReturn(true);
        mvc.perform(get("/api/auth/password-reset").param("token", "one-time-token"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("name=\"password\"")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("name=\"_csrf\"")));
    }

    @Test void passwordResetValidatesAndConsumesTheTokenOnlyAfterCsrf() throws Exception {
        when(reset.isPending("one-time-token")).thenReturn(true);
        when(reset.complete("one-time-token", "a-long-new-password")).thenReturn(true);

        mvc.perform(post("/api/auth/password-reset")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token").param("password", "a-long-new-password")
                        .param("confirmation", "a-long-new-password"))
                .andExpect(status().isForbidden());
        verify(reset, never()).complete(anyString(), anyString());

        mvc.perform(post("/api/auth/password-reset").with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token").param("password", "short")
                        .param("confirmation", "short"))
                .andExpect(status().isBadRequest());
        verify(reset, never()).complete(anyString(), anyString());

        mvc.perform(post("/api/auth/password-reset").with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token").param("password", "a-long-new-password")
                        .param("confirmation", "a-different-password"))
                .andExpect(status().isBadRequest());
        verify(reset, never()).complete(anyString(), anyString());

        mvc.perform(post("/api/auth/password-reset").with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token").param("password", "a-long-new-password")
                        .param("confirmation", "a-long-new-password"))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Location",
                        "http://localhost:5173/login?password-reset=success"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")));
        verify(reset).complete("one-time-token", "a-long-new-password");
    }

    @Test void backendOriginFormPostPassesScopedCorsAndRedirectsToLoginOnSuccess() throws Exception {
        when(reset.isPending("one-time-token")).thenReturn(true);
        when(reset.complete("one-time-token", "a-long-new-password")).thenReturn(true);

        mvc.perform(post("/api/auth/password-reset")
                        .header("Origin", "http://localhost:8080")
                        .header("Host", "localhost:8080")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token")
                        .param("password", "a-long-new-password")
                        .param("confirmation", "a-long-new-password"))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Location",
                        "http://localhost:5173/login?password-reset=success"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")));
        verify(reset).complete("one-time-token", "a-long-new-password");
    }

    @Test void loopbackAliasesAreAllowedOnlyForTheResetForm() throws Exception {
        when(reset.isPending("one-time-token")).thenReturn(true);
        when(reset.complete("one-time-token", "a-long-new-password")).thenReturn(true);

        mvc.perform(post("/api/auth/password-reset")
                        .header("Origin", "http://127.0.0.1:8080")
                        .header("Host", "localhost:8080")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token")
                        .param("password", "a-long-new-password")
                        .param("confirmation", "a-long-new-password"))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://127.0.0.1:8080"));

        mvc.perform(post("/api/auth/password-reset")
                        .header("Origin", "http://localhost:5173")
                        .header("Host", "localhost:8080")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token")
                        .param("password", "a-long-new-password")
                        .param("confirmation", "a-long-new-password"))
                .andExpect(status().isForbidden())
                .andExpect(content().string("Invalid CORS request"));
        verify(reset, times(1)).complete("one-time-token", "a-long-new-password");
    }

    @Test void resetFormRejectsUnlistedOriginsAndRejectsPasswordsOverTheBcryptByteLimit() throws Exception {
        mvc.perform(post("/api/auth/password-reset")
                        .header("Origin", "http://malicious.example")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token")
                        .param("password", "a-long-new-password")
                        .param("confirmation", "a-long-new-password"))
                .andExpect(status().isForbidden());

        when(reset.isPending("one-time-token")).thenReturn(true);
        String overBcryptByteLimit = "é".repeat(37);
        mvc.perform(post("/api/auth/password-reset")
                        .header("Origin", "http://localhost:8080")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("token", "one-time-token")
                        .param("password", overBcryptByteLimit)
                        .param("confirmation", overBcryptByteLimit))
                .andExpect(status().isBadRequest());
        verify(reset, never()).complete(anyString(), anyString());
    }
}
