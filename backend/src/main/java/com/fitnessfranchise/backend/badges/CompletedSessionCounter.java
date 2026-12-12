package com.fitnessfranchise.backend.badges;

import java.util.OptionalLong;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Counts only explicit, server-validated canonical sessions, never exercise rows. */
@Component
public class CompletedSessionCounter {
    private final JdbcTemplate jdbc;
    private final boolean enabled;
    public CompletedSessionCounter(JdbcTemplate jdbc,@Value("${fitness.badges.completed-sessions-enabled:false}") boolean enabled) {this.jdbc=jdbc;this.enabled=enabled;}
    public boolean tablesPresent() {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT to_regclass('public.badge_sessions') IS NOT NULL AND to_regclass('public.badge_session_activities') IS NOT NULL AND to_regclass('public.badge_session_programs') IS NOT NULL",Boolean.class));
    }
    public boolean available() { return enabled && tablesPresent(); }
    public OptionalLong count(long owner) {
        if(!available())return OptionalLong.empty();
        return countCanonical(owner);
    }
    /** Used only by the admin simulation to reuse badge thresholds without globally enabling the badge feature flag. */
    public OptionalLong countForSimulation(long owner) { return tablesPresent()?countCanonical(owner):OptionalLong.empty(); }
    private OptionalLong countCanonical(long owner) {
        return OptionalLong.of(jdbc.queryForObject("SELECT count(*) FROM public.badge_sessions WHERE adherent_id=? AND status='COMPLETED' AND completed_at<=CURRENT_TIMESTAMP AND performed_date<=(CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Paris')::date",Long.class,owner));
    }
}
