package com.fitnessfranchise.backend.badges;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class CompletedSessionCounterTest {
    @Test void disabledOrMissingIntegrationNeverCountsActivities() {
        var jdbc=mock(JdbcTemplate.class);
        assertThat(new CompletedSessionCounter(jdbc,false).count(123).isEmpty()).isTrue();verifyNoInteractions(jdbc);
        when(jdbc.queryForObject(anyString(),eq(Boolean.class))).thenReturn(false);
        assertThat(new CompletedSessionCounter(jdbc,true).count(123).isEmpty()).isTrue();
        verify(jdbc,times(1)).queryForObject(anyString(),eq(Boolean.class));verifyNoMoreInteractions(jdbc);
    }
}
