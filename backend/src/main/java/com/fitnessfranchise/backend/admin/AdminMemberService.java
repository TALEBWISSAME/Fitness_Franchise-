package com.fitnessfranchise.backend.admin;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AdminMemberService {
    private static final int PAGE_SIZE = 8;
    private static final String FROM = """
            FROM public.adherents a
            LEFT JOIN public.email_confirmations c ON c.adherent_id = a.id
            WHERE a.role = 'MEMBER'
            """;
    private static final String FILTERS = """
            AND STRPOS(LOWER(CONCAT_WS(' ', a.first_name, a.last_name, a.display_name, a.email)),
                LOWER(:search)) > 0
            AND (:status = 'ALL' OR a.blocked = (:status = 'BLOCKED'))
            AND (:verification = 'ALL' OR (c.confirmed_at IS NOT NULL) = (:verification = 'VERIFIED'))
            """;
    private static final RowMapper<Member> MEMBER = (row, index) -> new Member(
            row.getLong("id"), row.getString("first_name"), row.getString("last_name"),
            row.getString("display_name"), row.getString("email"), row.getObject("created_at", LocalDateTime.class),
            row.getBoolean("blocked"), row.getBoolean("verified"));
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;

    AdminMemberService(JdbcTemplate jdbc, NamedParameterJdbcTemplate named) {
        this.jdbc = jdbc;
        this.named = named;
    }

    @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    Listing list(String search, AccountStatus status, Verification verification, int page) {
        var stats = jdbc.queryForObject("""
                SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE NOT a.blocked) AS active,
                    COUNT(*) FILTER (WHERE a.blocked) AS blocked,
                    COUNT(*) FILTER (WHERE a.created_at >= (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Paris')
                        - INTERVAL '30 days') AS recent
                FROM public.adherents a WHERE a.role = 'MEMBER'
                """, (row, index) -> new Stats(row.getLong("total"), row.getLong("active"),
                    row.getLong("blocked"), row.getLong("recent")));
        var params = Map.of("search", search.strip(), "status", status.name(),
                "verification", verification.name(), "offset", (long) page * PAGE_SIZE, "limit", PAGE_SIZE);
        var rows = named.query("""
                SELECT a.id, a.first_name, a.last_name, a.display_name, a.email, a.created_at, a.blocked,
                    c.confirmed_at IS NOT NULL AS verified
                """ + FROM + FILTERS + """
                ORDER BY a.created_at DESC, a.id DESC LIMIT :limit OFFSET :offset
                """, params, MEMBER);
        long matching = named.queryForObject("SELECT COUNT(*) " + FROM + FILTERS, params, Long.class);
        return new Listing(stats, rows, page, PAGE_SIZE, matching);
    }

    void updateIdentity(long id, String firstName, String lastName, String displayName) {
        requireMember(jdbc.update("""
                UPDATE public.adherents SET first_name = NULLIF(BTRIM(?), ''), last_name = NULLIF(BTRIM(?), ''),
                    display_name = ?
                WHERE id = ? AND role = 'MEMBER'
                """, firstName, lastName, displayName.strip(), id));
    }

    void updateStatus(long id, boolean blocked) {
        requireMember(jdbc.update("""
                UPDATE public.adherents SET blocked = ?,
                    access_version = access_version + CASE WHEN blocked <> ? THEN 1 ELSE 0 END
                WHERE id = ? AND role = 'MEMBER'
                """, blocked, blocked, id));
    }

    private void requireMember(int updated) {
        if (updated != 1) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    enum AccountStatus { ALL, ACTIVE, BLOCKED }
    enum Verification { ALL, VERIFIED, UNVERIFIED }
    record Member(long id, String firstName, String lastName, String displayName, String email,
                  LocalDateTime registeredAt, boolean blocked, boolean emailVerified) {}
    record Stats(long total, long active, long blocked, long recent) {}
    record Listing(Stats stats, List<Member> members, int page, int pageSize, long matching) {}
}
