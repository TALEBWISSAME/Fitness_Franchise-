package com.fitnessfranchise.backend.badges;

import com.fitnessfranchise.backend.auth.AccountStore;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly=true)
public class BadgeService {
    private final AccountStore accounts;
    private final JdbcTemplate jdbc;
    private final CompletedSessionCounter sessions;
    private record Definition(String code,String name,int threshold) {}
    private static final List<Definition> DEFINITIONS=List.of(new Definition("FIRST_WORKOUT","Premier entraînement",1),
        new Definition("ON_TRACK","En bonne voie",5),new Definition("TEN_WORKOUTS","Cap des 10",10));
    public record Badge(String code,String name,int threshold,boolean unlocked,OffsetDateTime acquiredAt) {}
    public record View(boolean completionAvailable,Long completedSessions,List<Badge> badges) {}
    public BadgeService(AccountStore accounts,JdbcTemplate jdbc,CompletedSessionCounter sessions) {this.accounts=accounts;this.jdbc=jdbc;this.sessions=sessions;}
    private long owner(String email) {return accounts.findByEmail(email).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED)).id();}
    public View list(String email) {return view(owner(email),false);}
    @Transactional public View sync(String email) {return view(owner(email),true);}
    private View view(long owner,boolean sync) {
        if(!Boolean.TRUE.equals(jdbc.queryForObject("SELECT to_regclass('public.sport_badges') IS NOT NULL",Boolean.class))) {
            return new View(false,null,DEFINITIONS.stream().map(badge->new Badge(badge.code(),badge.name(),badge.threshold(),false,null)).toList());
        }
        var count=sessions.count(owner);
        if(sync && count.isPresent()) for(var badge:DEFINITIONS) if(count.getAsLong()>=badge.threshold()) {
            jdbc.update("INSERT INTO public.sport_badges(adherent_id,badge_code) VALUES (?,?) ON CONFLICT(adherent_id,badge_code) DO NOTHING",owner,badge.code());
        }
        var acquired=jdbc.query("SELECT badge_code,acquired_at FROM public.sport_badges WHERE adherent_id=?",
            (rs,row)->java.util.Map.entry(rs.getString(1),rs.getObject(2,OffsetDateTime.class)),owner).stream()
            .collect(java.util.stream.Collectors.toMap(java.util.Map.Entry::getKey,java.util.Map.Entry::getValue));
        return new View(count.isPresent(),count.isPresent()?count.getAsLong():null,DEFINITIONS.stream().map(badge->
            new Badge(badge.code(),badge.name(),badge.threshold(),acquired.containsKey(badge.code()),acquired.get(badge.code()))).toList());
    }
}
