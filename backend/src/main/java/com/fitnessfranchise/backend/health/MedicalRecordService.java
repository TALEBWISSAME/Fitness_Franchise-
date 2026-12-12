package com.fitnessfranchise.backend.health;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import java.math.BigDecimal;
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
        var account=accounts.findByEmail(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if(account.role()!=Role.MEMBER) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return account.id();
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
        lockAssignment(owner);
        var before=read(owner);
        jdbc.update("""
            INSERT INTO public.health_records(adherent_id,height_cm,weight_kg) VALUES (?,?,?)
            ON CONFLICT(adherent_id) DO UPDATE SET height_cm=EXCLUDED.height_cm, weight_kg=EXCLUDED.weight_kg
            """, owner, body.heightCm(), body.weightKg());
        if(table("health_measurement_shares")) {
            if(changed(before.heightCm(),body.heightCm()))jdbc.update("DELETE FROM public.health_measurement_shares WHERE adherent_id=? AND field='heightCm'",owner);
            if(changed(before.weightKg(),body.weightKg()))jdbc.update("DELETE FROM public.health_measurement_shares WHERE adherent_id=? AND field='weightKg'",owner);
        }
        return read(owner);
    }
    @Transactional public Item add(String email, ItemRequest body) {
        Long owner = owner(email);
        Long id = jdbc.queryForObject("INSERT INTO public.health_items(adherent_id,category,description) VALUES (?,?,?) RETURNING id",
            Long.class, owner, body.category().name(), body.description().strip());
        return new Item(id, body.category(), body.description().strip());
    }
    @Transactional public Item edit(String email, long id, ItemRequest body) {
        Long owner=owner(email);lockAssignment(owner);
        var previous=jdbc.query("SELECT category,description FROM public.health_items WHERE id=? AND adherent_id=?",(r,n)->new Item(id,Category.valueOf(r.getString(1)),r.getString(2)),id,owner);
        int changed = jdbc.update("UPDATE public.health_items SET category=?, description=? WHERE id=? AND adherent_id=?",
            body.category().name(), body.description().strip(), id, owner);
        requireFound(changed);
        if(table("health_item_shares") && (!previous.getFirst().description().equals(body.description().strip()) || previous.getFirst().category()!=body.category()))
            jdbc.update("DELETE FROM public.health_item_shares WHERE item_id=?",id);
        return new Item(id, body.category(), body.description().strip());
    }
    @Transactional public void delete(String email, long id) {
        Long owner=owner(email);lockAssignment(owner);
        requireFound(jdbc.update("DELETE FROM public.health_items WHERE id=? AND adherent_id=?", id, owner));
    }
    private boolean table(String name) { return Boolean.TRUE.equals(jdbc.queryForObject("SELECT to_regclass(?) IS NOT NULL",Boolean.class,"public."+name)); }
    private void lockAssignment(long owner) {
        if(table("coach_assignments"))jdbc.query("SELECT member_id FROM public.coach_assignments WHERE member_id=? FOR UPDATE",(r,n)->r.getLong(1),owner);
    }
    private boolean changed(BigDecimal before,BigDecimal after) { return before==null ? after!=null : after==null || before.compareTo(after)!=0; }
    private void requireFound(int changed) {
        if (changed == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
