package com.fitnessfranchise.backend.health;

import com.fitnessfranchise.backend.auth.AccountStore;
import static com.fitnessfranchise.backend.health.MedicalRecordController.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly=true)
public class MedicalRecordService {
    private final AccountStore accounts;
    private final JdbcTemplate jdbc;
    public MedicalRecordService(AccountStore accounts, JdbcTemplate jdbc) { this.accounts=accounts; this.jdbc=jdbc; }
    private Long owner(String email) {
        if (email == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return accounts.findByEmail(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).id();
    }
    public RecordResponse get(String email) { return read(owner(email)); }
    private RecordResponse read(Long owner) {
        var measurements = jdbc.query("SELECT height_cm, weight_kg FROM public.health_records WHERE adherent_id=?",
            (rs, row) -> new Measurements(rs.getBigDecimal(1), rs.getBigDecimal(2)), owner)
            .stream().findFirst().orElse(new Measurements(null, null));
        var items = jdbc.query("SELECT id, category, description FROM public.health_items WHERE adherent_id=? ORDER BY id",
            (rs, row) -> new Item(rs.getLong(1), Category.valueOf(rs.getString(2)), rs.getString(3)), owner);
        return new RecordResponse(measurements.heightCm(), measurements.weightKg(), items);
    }
    @Transactional public RecordResponse update(String email, Measurements body) {
        Long owner = owner(email);
        jdbc.update("""
            INSERT INTO public.health_records(adherent_id,height_cm,weight_kg) VALUES (?,?,?)
            ON CONFLICT(adherent_id) DO UPDATE SET height_cm=EXCLUDED.height_cm, weight_kg=EXCLUDED.weight_kg
            """, owner, body.heightCm(), body.weightKg());
        return read(owner);
    }
    @Transactional public Item add(String email, ItemRequest body) {
        Long owner = owner(email);
        Long id = jdbc.queryForObject("INSERT INTO public.health_items(adherent_id,category,description) VALUES (?,?,?) RETURNING id",
            Long.class, owner, body.category().name(), body.description().strip());
        return new Item(id, body.category(), body.description().strip());
    }
    @Transactional public Item edit(String email, long id, ItemRequest body) {
        int changed = jdbc.update("UPDATE public.health_items SET category=?, description=? WHERE id=? AND adherent_id=?",
            body.category().name(), body.description().strip(), id, owner(email));
        requireFound(changed);
        return new Item(id, body.category(), body.description().strip());
    }
    @Transactional public void delete(String email, long id) {
        requireFound(jdbc.update("DELETE FROM public.health_items WHERE id=? AND adherent_id=?", id, owner(email)));
    }
    private void requireFound(int changed) {
        if (changed == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
