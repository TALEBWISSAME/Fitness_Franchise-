package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.auth.AdherentRepository;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminMemberTrendService {
    private final AdherentRepository adherents;
    private final Clock clock;

    @Autowired
    public AdminMemberTrendService(AdherentRepository adherents) {
        this(adherents, Clock.system(ZoneId.of("Europe/Paris")));
    }

    AdminMemberTrendService(AdherentRepository adherents, Clock clock) {
        this.adherents = adherents;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Trend trend(int days) {
        if (!Set.of(7, 30, 90, 365).contains(days)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Période autorisée : 7, 30, 90 ou 365 jours");
        }
        LocalDate end = LocalDate.now(clock);
        LocalDate start = end.minusDays(days - 1L);
        var rows = adherents.memberRegistrationsBefore(end.plusDays(1).atStartOfDay());
        long total = 0;
        Map<LocalDate, Long> daily = new HashMap<>();
        for (var row : rows) {
            if (row.getDay().isBefore(start)) total += row.getRegistrations();
            else daily.merge(row.getDay(), row.getRegistrations(), Long::sum);
        }
        List<Point> points = new ArrayList<>();
        for (LocalDate date = start; !date.isAfter(end); date = date.plusDays(1)) {
            total += daily.getOrDefault(date, 0L);
            points.add(new Point(date, total));
        }
        return new Trend(days, start, end, points,
            "Courbe fondée sur les dates enregistrées des comptes actuellement MEMBER. Certaines dates historiques peuvent provenir d’une migration ; les comptes supprimés et changements de rôle ne sont pas reconstitués.");
    }

    public record Point(LocalDate date, long count) {}
    public record Trend(int days, LocalDate from, LocalDate to, List<Point> points, String warning) {}
}
