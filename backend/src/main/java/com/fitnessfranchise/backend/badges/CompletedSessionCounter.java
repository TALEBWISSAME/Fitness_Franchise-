package com.fitnessfranchise.backend.badges;

import java.util.OptionalLong;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Adapter awaiting the team's authenticated completion event. Never infer completion from a planned date. */
@Component
public class CompletedSessionCounter {
    private final JdbcTemplate jdbc;
    private final boolean enabled;
    public CompletedSessionCounter(JdbcTemplate jdbc,@Value("${fitness.badges.completed-sessions-enabled:false}") boolean enabled) {
        this.jdbc=jdbc;this.enabled=enabled;
    }
    public OptionalLong count(long owner) {
        if(!enabled) return OptionalLong.empty();
        Boolean available=jdbc.queryForObject("""
            SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
            AND table_name='activities' AND column_name='completed_at' AND data_type='timestamp with time zone')
            """,Boolean.class);
        if(!Boolean.TRUE.equals(available)) return OptionalLong.empty();
        return OptionalLong.of(jdbc.queryForObject("""
            SELECT count(*) FROM public.activities WHERE adherent_id=? AND completed_at IS NOT NULL
            AND completed_at<=CURRENT_TIMESTAMP AND date<=(CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Paris')
            """,Long.class,owner));
    }
}
