package com.fitnessfranchise.backend.assignment;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CoachAssignmentService {
    private static final int PAGE_SIZE = 8;
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;

    public CoachAssignmentService(JdbcTemplate jdbc, NamedParameterJdbcTemplate named) {
        this.jdbc = jdbc;
        this.named = named;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Listing list(String search, AssignmentStatus status, int page) {
        var stats = jdbc.queryForObject("""
                SELECT COUNT(*) AS total_members,
                    COUNT(*) FILTER (WHERE ca.member_id IS NOT NULL) AS assigned_members,
                    COUNT(*) FILTER (WHERE ca.member_id IS NULL) AS unassigned_members,
                    (SELECT COUNT(*) FROM public.adherents c
                     WHERE c.role = 'COACH' AND NOT c.blocked
                       AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s
                                       WHERE s.adherent_id = c.id)) AS active_coaches
                FROM public.adherents m
                LEFT JOIN public.coach_assignments ca ON ca.member_id = m.id
                WHERE m.role = 'MEMBER'
                """, (row, index) -> new Stats(row.getLong("total_members"),
                    row.getLong("assigned_members"), row.getLong("unassigned_members"),
                    row.getLong("active_coaches")));

        var params = Map.of("search", search.strip(), "status", status.name(),
                "offset", (long) page * PAGE_SIZE, "limit", PAGE_SIZE);
        String from = """
                FROM public.adherents m
                LEFT JOIN public.coach_assignments ca ON ca.member_id = m.id
                LEFT JOIN public.adherents c ON c.id = ca.coach_id AND c.role = 'COACH'
                WHERE m.role = 'MEMBER'
                """;
        String filters = """
                AND STRPOS(LOWER(CONCAT_WS(' ', m.first_name, m.last_name, m.display_name, m.email,
                    c.first_name, c.last_name, c.display_name, c.email)), LOWER(:search)) > 0
                AND (:status = 'ALL' OR (ca.member_id IS NOT NULL) = (:status = 'ASSIGNED'))
                """;
        var members = named.query("""
                SELECT m.id, m.first_name, m.last_name, m.display_name, m.email, m.blocked,
                    ca.coach_id, ca.assigned_at,
                    COALESCE(NULLIF(BTRIM(CONCAT_WS(' ', NULLIF(c.first_name, ''), NULLIF(c.last_name, ''))), ''),
                        c.display_name) AS coach_name,
                    c.email AS coach_email, c.blocked AS coach_blocked
                """ + from + filters + """
                ORDER BY m.created_at DESC, m.id DESC LIMIT :limit OFFSET :offset
                """, params, (row, index) -> new MemberAssignment(row.getLong("id"),
                row.getString("first_name"), row.getString("last_name"), row.getString("display_name"),
                row.getString("email"), nullableLong(row, "coach_id"), row.getString("coach_name"),
                row.getString("coach_email"), nullableBoolean(row, "blocked"),
                nullableBoolean(row, "coach_blocked"), row.getObject("assigned_at", LocalDateTime.class)));
        long matching = named.queryForObject("SELECT COUNT(*) " + from + filters, params, Long.class);
        var coaches = jdbc.query("""
                SELECT c.id, c.display_name, c.email
                FROM public.adherents c
                WHERE c.role = 'COACH' AND NOT c.blocked
                  AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id = c.id)
                ORDER BY LOWER(c.display_name), c.id
                """, (row, index) -> new ActiveCoach(row.getLong("id"),
                row.getString("display_name"), row.getString("email")));
        return new Listing(stats, members, coaches, page, PAGE_SIZE, matching);
    }

    @Transactional
    public void assign(long memberId, long coachId) {
        if (memberId <= 0 || coachId <= 0 || memberId == coachId) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid member or coach");
        }
        var accounts = jdbc.query("""
                SELECT a.id, a.role, a.blocked,
                    EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id = a.id) AS setup_pending
                FROM public.adherents a
                WHERE a.id IN (?, ?)
                ORDER BY a.id
                FOR UPDATE
                """, (row, index) -> new AccountState(row.getLong("id"), row.getString("role"),
                row.getBoolean("blocked"), row.getBoolean("setup_pending")), memberId, coachId);
        var member = accounts.stream().filter(account -> account.id() == memberId).findFirst().orElse(null);
        var coach = accounts.stream().filter(account -> account.id() == coachId).findFirst().orElse(null);
        if (member == null || coach == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (!"MEMBER".equals(member.role()) || !"COACH".equals(coach.role())
                || member.blocked() || coach.blocked() || coach.setupPending()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Both accounts must be active and have the expected roles");
        }
        int changed = jdbc.update("""
                INSERT INTO public.coach_assignments (member_id, coach_id)
                VALUES (?, ?)
                ON CONFLICT (member_id) DO UPDATE
                SET coach_id = EXCLUDED.coach_id, assigned_at = statement_timestamp()
                WHERE public.coach_assignments.coach_id <> EXCLUDED.coach_id
                """, memberId, coachId);
        if (changed != 1) throw new ResponseStatusException(HttpStatus.CONFLICT, "Assignment is unchanged");
    }

    @Transactional
    public void remove(long memberId) {
        int removed = jdbc.update("""
                DELETE FROM public.coach_assignments ca
                USING public.adherents m
                WHERE ca.member_id = m.id AND m.id = ? AND m.role = 'MEMBER'
                """, memberId);
        if (removed != 1) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @Transactional(readOnly = true)
    public List<CoachMember> myMembers(String coachEmail) {
        return jdbc.query("""
                SELECT m.id, m.first_name, m.last_name, m.display_name, m.email
                FROM public.coach_assignments ca
                JOIN public.adherents c ON c.id = ca.coach_id
                JOIN public.adherents m ON m.id = ca.member_id
                WHERE LOWER(c.email) = LOWER(?) AND c.role = 'COACH' AND NOT c.blocked
                  AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id = c.id)
                  AND m.role = 'MEMBER' AND NOT m.blocked
                ORDER BY LOWER(m.display_name), m.id
                """, (row, index) -> new CoachMember(row.getLong("id"), row.getString("first_name"),
                row.getString("last_name"), row.getString("display_name"), row.getString("email")), coachEmail);
    }

    @Transactional(readOnly = true)
    public CoachMember myMember(String coachEmail, long memberId) {
        return jdbc.query("""
                SELECT m.id, m.first_name, m.last_name, m.display_name, m.email
                FROM public.coach_assignments ca
                JOIN public.adherents c ON c.id = ca.coach_id
                JOIN public.adherents m ON m.id = ca.member_id
                WHERE LOWER(c.email) = LOWER(?) AND c.role = 'COACH' AND NOT c.blocked
                  AND NOT EXISTS (SELECT 1 FROM public.coach_password_setup s WHERE s.adherent_id = c.id)
                  AND m.id = ? AND m.role = 'MEMBER' AND NOT m.blocked
                """, (row, index) -> new CoachMember(row.getLong("id"), row.getString("first_name"),
                row.getString("last_name"), row.getString("display_name"), row.getString("email")),
                coachEmail, memberId).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private static Long nullableLong(java.sql.ResultSet row, String column) throws java.sql.SQLException {
        long value = row.getLong(column);
        return row.wasNull() ? null : value;
    }

    private static Boolean nullableBoolean(java.sql.ResultSet row, String column) throws java.sql.SQLException {
        boolean value = row.getBoolean(column);
        return row.wasNull() ? null : value;
    }

    public enum AssignmentStatus { ALL, ASSIGNED, UNASSIGNED }
    private record AccountState(long id, String role, boolean blocked, boolean setupPending) {}
    public record Stats(long totalMembers, long assignedMembers, long unassignedMembers, long activeCoaches) {}
    public record ActiveCoach(long id, String displayName, String email) {}
    public record MemberAssignment(long id, String firstName, String lastName, String displayName, String email,
                                   Long coachId, String coachName, String coachEmail, Boolean blocked,
                                   Boolean coachBlocked, LocalDateTime assignedAt) {}
    public record Listing(Stats stats, List<MemberAssignment> members, List<ActiveCoach> coaches, int page,
                          int pageSize, long matching) {}
    public record CoachMember(long id, String firstName, String lastName, String displayName, String email) {}
}
