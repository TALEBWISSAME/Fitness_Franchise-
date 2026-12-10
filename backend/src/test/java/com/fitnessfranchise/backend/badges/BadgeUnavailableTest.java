package com.fitnessfranchise.backend.badges;

import com.fitnessfranchise.backend.auth.AccountStore;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class BadgeUnavailableTest {
    @Test void missingTableReturnsExplicitUnavailableWithoutCountingOrWriting() {
        var accounts=mock(AccountStore.class);
        when(accounts.findByEmail("fixture@example.test")).thenReturn(Optional.of(new AccountStore.Account(123L,"fixture@example.test","Fictif","unused")));
        var jdbc=mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(),eq(Boolean.class))).thenReturn(false);
        var sessions=mock(CompletedSessionCounter.class);
        var service=new BadgeService(accounts,jdbc,sessions);
        var result=service.sync("fixture@example.test");
        assertThat(result.completionAvailable()).isFalse();assertThat(result.completedSessions()).isNull();
        assertThat(result.badges()).hasSize(3).noneMatch(BadgeService.Badge::unlocked);
        verifyNoInteractions(sessions);
        verify(jdbc).queryForObject("SELECT to_regclass('public.sport_badges') IS NOT NULL",Boolean.class);
        verifyNoMoreInteractions(jdbc);
    }
}
