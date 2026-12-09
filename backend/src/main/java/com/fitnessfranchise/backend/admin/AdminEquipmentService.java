package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.equipment.Equipment;
import com.fitnessfranchise.backend.equipment.EquipmentRepository;
import com.fitnessfranchise.backend.equipment.EquipmentStatus;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AdminEquipmentService {
    private static final int PAGE_SIZE = 8;
    private static final String FROM = """
            FROM public.equipments e
            WHERE STRPOS(LOWER(CONCAT_WS(' ', e.id, e.name, e.type, e.category)), LOWER(:search)) > 0
              AND (:status = 'ALL' OR e.status = :status)
              AND (:category = '' OR LOWER(e.category) = LOWER(:category))
            """;
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;
    private final EquipmentRepository equipments;

    AdminEquipmentService(JdbcTemplate jdbc, NamedParameterJdbcTemplate named, EquipmentRepository equipments) {
        this.jdbc = jdbc;
        this.named = named;
        this.equipments = equipments;
    }

    @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    Listing list(String search, EquipmentFilter status, String category, int page) {
        var stats = jdbc.queryForObject("""
                SELECT COUNT(*) AS total,
                    COUNT(*) FILTER (WHERE status = 'AVAILABLE') AS available,
                    COUNT(*) FILTER (WHERE status = 'MAINTENANCE') AS maintenance,
                    COUNT(*) FILTER (WHERE status = 'DISABLED') AS disabled
                FROM public.equipments
                """, (row, index) -> new Stats(row.getLong("total"), row.getLong("available"),
                    row.getLong("maintenance"), row.getLong("disabled")));
        var params = Map.of("search", search.strip(), "status", status.name(),
                "category", category.strip(), "offset", (long) page * PAGE_SIZE, "limit", PAGE_SIZE);
        var rows = named.query("""
                SELECT e.id, e.name, e.type, e.category, e.status
                """ + FROM + """
                ORDER BY LOWER(e.name), e.id LIMIT :limit OFFSET :offset
                """, params, (row, index) -> new Machine(row.getLong("id"), row.getString("name"),
                row.getString("type"), row.getString("category"), EquipmentStatus.valueOf(row.getString("status"))));
        long matching = named.queryForObject("SELECT COUNT(*) " + FROM, params, Long.class);
        List<String> categories = jdbc.query("""
                SELECT category FROM public.equipments
                GROUP BY category
                ORDER BY MIN(LOWER(category))
                """, (row, index) -> row.getString("category"));
        return new Listing(stats, rows, categories, page, PAGE_SIZE, matching);
    }

    @Transactional
    Machine create(String name, String type, String category, EquipmentStatus status) {
        return Machine.from(equipments.save(new Equipment(null, name.strip(), normalizeType(type),
                normalizeCategory(category), status)));
    }

    @Transactional
    void update(long id, String name, String type, String category, EquipmentStatus status) {
        Equipment equipment = requireEquipmentForUpdate(id);
        equipment.update(name.strip(), normalizeType(type), normalizeCategory(category), status);
        equipments.save(equipment);
    }

    @Transactional
    void updateStatus(long id, EquipmentStatus status) {
        Equipment equipment = requireEquipmentForUpdate(id);
        equipment.update(equipment.getName(), equipment.getType(), equipment.getCategory(), status);
        equipments.save(equipment);
    }

    private Equipment requireEquipmentForUpdate(long id) {
        return equipments.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private static String normalizeType(String type) {
        return type.strip().toUpperCase(Locale.ROOT);
    }

    private static String normalizeCategory(String category) {
        return category.strip().toLowerCase(Locale.ROOT);
    }

    enum EquipmentFilter { ALL, AVAILABLE, MAINTENANCE, DISABLED }
    record Stats(long total, long available, long maintenance, long disabled) {}
    record Machine(long id, String name, String type, String category, EquipmentStatus status) {
        static Machine from(Equipment equipment) {
            return new Machine(equipment.getId(), equipment.getName(), equipment.getType(),
                    equipment.getCategory(), equipment.getStatus());
        }
    }
    record Listing(Stats stats, List<Machine> machines, List<String> categories,
                   int page, int pageSize, long matching) {}
}
