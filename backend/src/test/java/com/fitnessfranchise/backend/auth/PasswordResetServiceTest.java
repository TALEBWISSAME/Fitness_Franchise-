package com.fitnessfranchise.backend.auth;

import java.net.URI;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PasswordResetServiceTest {
    private static final String TOKEN = "A".repeat(43);
    private static final String PASSWORD = "correct-horse-new-password";
    private static final String PASSWORD_HASH = "$2a$12$stored-bcrypt-hash";

    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private PasswordResetService service;

    @BeforeEach
    void setUp() throws Exception {
        service = new PasswordResetService(jdbc, encoder, mock(JavaMailSender.class),
                "no-reply@example.test", URI.create("http://localhost:8080/api/auth/password-reset"));
    }

    @Test
    void malformedTokensAreRejectedBeforeDatabaseAccess() {
        assertThat(service.isPending("not-a-token")).isFalse();
        assertThat(service.complete("not-a-token", PASSWORD)).isFalse();
        verifyNoInteractions(jdbc, encoder);
    }

    @Test
    void expiredOrAlreadyConsumedTokensCannotChangeThePassword() {
        when(jdbc.queryForObject(anyString(), eq(Boolean.class), any(Object[].class))).thenReturn(false);
        when(jdbc.query(anyString(), any(RowMapper.class), any(Object[].class))).thenReturn(List.of());

        assertThat(service.isPending(TOKEN)).isFalse();
        assertThat(service.complete(TOKEN, PASSWORD)).isFalse();

        ArgumentCaptor<String> pendingSql = ArgumentCaptor.forClass(String.class);
        verify(jdbc).queryForObject(pendingSql.capture(), eq(Boolean.class), any(Object[].class));
        assertThat(pendingSql.getValue()).contains("expires_at > statement_timestamp()");
        ArgumentCaptor<String> completionSql = ArgumentCaptor.forClass(String.class);
        verify(jdbc).query(completionSql.capture(), any(RowMapper.class), any(Object[].class));
        assertThat(completionSql.getValue()).contains("expires_at > statement_timestamp()", "FOR UPDATE");
        verify(jdbc, never()).update(anyString(), any(Object[].class));
        verifyNoInteractions(encoder);
    }

    @Test
    void validTokenIsConsumedOnceAndOnlyTheEncodedPasswordIsPersisted() {
        when(jdbc.query(anyString(), any(RowMapper.class), any(Object[].class)))
                .thenReturn(List.of(42L), List.of());
        when(encoder.encode(PASSWORD)).thenReturn(PASSWORD_HASH);
        when(jdbc.update(anyString(), any(Object[].class))).thenReturn(1);

        assertThat(service.complete(TOKEN, PASSWORD)).isTrue();
        assertThat(service.complete(TOKEN, PASSWORD)).isFalse();

        verify(encoder, times(1)).encode(PASSWORD);
        ArgumentCaptor<String> sql = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<Object[]> values = ArgumentCaptor.forClass(Object[].class);
        verify(jdbc, times(2)).update(sql.capture(), values.capture());
        assertThat(sql.getAllValues().get(0)).contains("UPDATE public.adherents SET password_hash");
        assertThat(values.getAllValues().get(0)).containsExactly(PASSWORD_HASH, 42L);
        assertThat(sql.getAllValues().get(1)).isEqualTo("DELETE FROM public.password_reset_tokens WHERE adherent_id = ?");
        assertThat(values.getAllValues().get(1)).containsExactly(42L);
    }
}
