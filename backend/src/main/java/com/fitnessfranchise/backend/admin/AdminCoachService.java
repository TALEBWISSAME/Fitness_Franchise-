package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.auth.CoachPasswordSetupService;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AdminCoachService {
    private static final int PAGE_SIZE = 6;
    private static final String FROM = """
            FROM public.adherents a
            WHERE a.role = 'COACH'
            """;
    private static final String FILTERS = """
            AND STRPOS(LOWER(CONCAT_WS(' ', a.first_name, a.last_name, a.display_name, a.email)),
                LOWER(:search)) > 0
            AND (:status = 'ALL' OR a.blocked = (:status = 'BLOCKED'))
            """;
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;
    private final CoachPasswordSetupService passwordSetup;

    AdminCoachService(JdbcTemplate jdbc, NamedParameterJdbcTemplate named, CoachPasswordSetupService passwordSetup) {
        this.jdbc = jdbc;
        this.named = named;
        this.passwordSetup = passwordSetup;
    }

    @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    Listing list(String search, AccountStatus status, int page) {
        var stats = jdbc.queryForObject("""
                SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE NOT blocked) AS active,
                    COUNT(*) FILTER (WHERE blocked) AS blocked,
                    COUNT(*) FILTER (WHERE created_at >= (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Paris')
                        - INTERVAL '30 days') AS recent
                FROM public.adherents WHERE role = 'COACH'
                """, (row, index) -> new Stats(row.getLong("total"), row.getLong("active"),
                    row.getLong("blocked"), row.getLong("recent")));
        var params = Map.of("search", search.strip(), "status", status.name(),
                "offset", (long) page * PAGE_SIZE, "limit", PAGE_SIZE);
        var rows = named.query("""
                SELECT a.id, a.first_name, a.last_name, a.display_name, a.email,
                    a.created_at, a.blocked
                """ + FROM + FILTERS + """
                ORDER BY a.created_at DESC, a.id DESC LIMIT :limit OFFSET :offset
                """, params, (row, index) -> new Coach(row.getLong("id"), row.getString("first_name"),
                    row.getString("last_name"), row.getString("display_name"), row.getString("email"),
                    row.getObject("created_at", LocalDateTime.class), row.getBoolean("blocked")));
        long matching = named.queryForObject("SELECT COUNT(*) " + FROM + FILTERS, params, Long.class);
        return new Listing(stats, rows, page, PAGE_SIZE, matching);
    }

    Coach create(String email, String firstName, String lastName) {
        var created = passwordSetup.create(email, firstName, lastName);
        return new Coach(created.id(), created.firstName(), created.lastName(), created.displayName(),
                created.email(), created.registeredAt(), false);
    }

    void updateIdentity(long id, String firstName, String lastName) {
        String first = firstName.strip();
        String last = lastName.strip();
        requireCoach(jdbc.update("""
                UPDATE public.adherents
                SET first_name = ?, last_name = ?, display_name = ?
                WHERE id = ? AND role = 'COACH'
                """, first, last, first + " " + last, id));
    }

    void updateStatus(long id, boolean blocked) {
        requireCoach(jdbc.update("""
                UPDATE public.adherents SET blocked = ?,
                    access_version = access_version + CASE WHEN blocked <> ? THEN 1 ELSE 0 END
                WHERE id = ? AND role = 'COACH'
                """, blocked, blocked, id));
    }

    private void requireCoach(int updated) {
        if (updated != 1) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    enum AccountStatus { ALL, ACTIVE, BLOCKED }
    record Coach(long id, String firstName, String lastName, String displayName, String email,
                 LocalDateTime registeredAt, boolean blocked) {}
    record Stats(long total, long active, long blocked, long recent) {}
    record Listing(Stats stats, List<Coach> coaches, int page, int pageSize, long matching) {}
}
