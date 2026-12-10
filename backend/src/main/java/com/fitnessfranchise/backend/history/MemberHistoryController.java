package com.fitnessfranchise.backend.history;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import com.fitnessfranchise.backend.badges.BadgeService;
import com.fitnessfranchise.backend.nutrition.MealService;
import com.fitnessfranchise.backend.nutrition.MealController.Meal;
import java.time.*;
import java.util.List;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me/history")
public class MemberHistoryController {
 private static final ZoneId PARIS=ZoneId.of("Europe/Paris");
 private final AccountStore accounts; private final JdbcTemplate jdbc; private final MealService meals; private final BadgeService badges;
 public MemberHistoryController(AccountStore accounts,JdbcTemplate jdbc,MealService meals,BadgeService badges) {
  this.accounts=accounts; this.jdbc=jdbc; this.meals=meals; this.badges=badges;
 }
 public record HealthEvent(long id,OffsetDateTime occurredAt,String subject,String action,String beforeData,String afterData) {}
 public record History(LocalDate start,LocalDate end,boolean healthAvailable,List<HealthEvent> health,List<Meal> meals,List<BadgeService.Badge> badges) {}
 @GetMapping @Transactional
 public ResponseEntity<History> get(Authentication authentication) {
  if(authentication==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  String email=authentication.getName();
  var account=accounts.findByEmail(email).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
  if(account.role()!=Role.MEMBER)throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  LocalDate end=LocalDate.now(PARIS),start=end.minusDays(29);
  var from=start.atStartOfDay(PARIS).toOffsetDateTime(); var until=end.plusDays(1).atStartOfDay(PARIS).toOffsetDateTime();
  boolean available=Boolean.TRUE.equals(jdbc.queryForObject("SELECT to_regclass('public.health_history') IS NOT NULL",Boolean.class));
  List<HealthEvent> events=available?jdbc.query("SELECT id,occurred_at,subject,action,before_data::text,after_data::text FROM public.health_history WHERE adherent_id=? AND occurred_at>=? AND occurred_at<? ORDER BY occurred_at DESC,id DESC",
   (rs,n)->new HealthEvent(rs.getLong(1),rs.getObject(2,OffsetDateTime.class),rs.getString(3),rs.getString(4),rs.getString(5),rs.getString(6)),account.id(),from,until):List.of();
  var earned=badges.list(email).badges().stream().filter(b->b.unlocked()&&b.acquiredAt()!=null&&!b.acquiredAt().isBefore(from)&&b.acquiredAt().isBefore(until)).toList();
  return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new History(start,end,available,events,meals.listRange(email,start,end),earned));
 }
}
