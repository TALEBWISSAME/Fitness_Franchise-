package com.fitnessfranchise.backend.history;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import com.fitnessfranchise.backend.badges.BadgeService;
import com.fitnessfranchise.backend.config.WebConfig;
import com.fitnessfranchise.backend.nutrition.MealService;
import java.util.List;
import java.util.Optional;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(MemberHistoryController.class)
@Import(WebConfig.class)
class MemberHistoryApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean AccountStore accounts;
    @MockitoBean JdbcTemplate jdbc;
    @MockitoBean MealService meals;
    @MockitoBean BadgeService badges;

    @BeforeEach void emptyMemberHistory() {
        when(accounts.findByEmail("member@example.test")).thenReturn(Optional.of(
            new AccountStore.Account(12L, "member@example.test", "Member", "hash", null, null, null, Role.MEMBER)));
        when(jdbc.queryForObject("SELECT to_regclass('public.health_history') IS NOT NULL", Boolean.class))
            .thenReturn(true);
        when(jdbc.query(anyString(), any(org.springframework.jdbc.core.RowMapper.class), anyLong(), any(), any()))
            .thenReturn(List.of());
        when(meals.listRange(eq("member@example.test"), any(), any())).thenReturn(List.of());
        when(badges.list("member@example.test")).thenReturn(new BadgeService.View(true, 0L, List.of()));
    }

    @Test void memberCanLoadEmptyHistoryAndGetsEmptyCollections() throws Exception {
        mvc.perform(get("/api/me/history").with(user("member@example.test").roles("MEMBER")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.health").isEmpty())
            .andExpect(jsonPath("$.meals").isEmpty())
            .andExpect(jsonPath("$.badges").isEmpty());
        LocalDate today = LocalDate.now(ZoneId.of("Europe/Paris"));
        verify(meals).listRange("member@example.test", today.minusDays(29), today);
    }

    @Test void historyRequiresMemberRoleAndAuthentication() throws Exception {
        mvc.perform(get("/api/me/history").with(user("coach@example.test").roles("COACH")))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/me/history")).andExpect(status().isUnauthorized());
    }
}
