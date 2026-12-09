package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.auth.AdherentRepository;
import java.time.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class AdminMemberTrendServiceTest {
    private final AdherentRepository repository = mock(AdherentRepository.class);
    // Paris has already crossed midnight while UTC is still on the previous date.
    private final Clock clock = Clock.fixed(Instant.parse("2026-11-09T23:30:00Z"), ZoneId.of("Europe/Paris"));
    private final AdminMemberTrendService service = new AdminMemberTrendService(repository, clock);

    private AdherentRepository.RegistrationDay row(String date, long count) {
        var row = mock(AdherentRepository.RegistrationDay.class);
        when(row.getDay()).thenReturn(LocalDate.parse(date));
        when(row.getRegistrations()).thenReturn(count);
        return row;
    }

    @Test void includesBaselineAndFirstAndLastDayWithGapsFilled() {
        var rows = List.of(row("2026-10-01", 4), row("2026-11-04", 2), row("2026-11-06", 3), row("2026-11-10", 1));
        when(repository.memberRegistrationsBefore(LocalDateTime.parse("2026-11-11T00:00:00")))
            .thenReturn(rows);
        var result = service.trend(7);
        assertThat(result.from()).isEqualTo(LocalDate.parse("2026-11-04"));
        assertThat(result.to()).isEqualTo(LocalDate.parse("2026-11-10"));
        assertThat(result.points()).extracting(AdminMemberTrendService.Point::count)
            .containsExactly(6L, 6L, 9L, 9L, 9L, 9L, 10L);
        assertThat(result.warning()).contains("migration", "actuellement MEMBER");
        verify(repository).memberRegistrationsBefore(LocalDateTime.parse("2026-11-11T00:00:00"));
    }

    @ParameterizedTest @ValueSource(ints = {7, 30, 90, 365})
    void periodsContainExactlyRequestedCalendarDaysAndRealZeros(int days) {
        when(repository.memberRegistrationsBefore(any())).thenReturn(List.of());
        var result = service.trend(days);
        assertThat(result.points()).hasSize(days).allMatch(point -> point.count() == 0);
        for (int i = 0; i < days; i++) assertThat(result.points().get(i).date()).isEqualTo(result.from().plusDays(i));
    }

    @ParameterizedTest @ValueSource(ints = {-1, 0, 1, 8, 31, 366})
    void rejectsOtherPeriodsWithoutQueryingDatabase(int days) {
        assertThatThrownBy(() -> service.trend(days)).isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
            .matches(error -> ((org.springframework.web.server.ResponseStatusException) error).getStatusCode().value() == 400);
        verifyNoInteractions(repository);
    }
}
