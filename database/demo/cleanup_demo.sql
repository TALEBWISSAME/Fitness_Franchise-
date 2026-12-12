-- Removes feature data owned by the two dedicated demo accounts only.
-- Deliberately keeps the demo login accounts and their confirmed email records.
-- Run against fitness_franchise as schema owner.
BEGIN;
DO $clean$
DECLARE a BIGINT; s BIGINT;
BEGIN
 SELECT adam_id,sarah_id INTO a,s FROM public.demo_seed_registry
  WHERE seed_key='fitness-franchise-defense-v1';
 IF a IS NULL OR s IS NULL THEN
  RAISE NOTICE 'No Fitness Franchise demo seed was registered.';
  RETURN;
 END IF;
 DELETE FROM public.badge_session_activities WHERE session_id IN (SELECT id FROM public.badge_sessions WHERE adherent_id IN (a,s));
 DELETE FROM public.badge_session_programs WHERE session_id IN (SELECT id FROM public.badge_sessions WHERE adherent_id IN (a,s));
 DELETE FROM public.sport_badges WHERE adherent_id IN (a,s);
 DELETE FROM public.badge_sessions WHERE adherent_id IN (a,s);
 DELETE FROM public.training_results WHERE exercise_id IN (SELECT e.id FROM public.training_exercises e JOIN public.training_programs p ON p.id=e.program_id WHERE p.member_id IN (a,s));
 DELETE FROM public.training_exercises WHERE program_id IN (SELECT id FROM public.training_programs WHERE member_id IN (a,s));
 DELETE FROM public.training_programs WHERE member_id IN (a,s);
 DELETE FROM public.activity_stats WHERE activity_id IN (SELECT id FROM public.activities WHERE adherent_id IN (a,s));
 DELETE FROM public.activities WHERE adherent_id IN (a,s);
 DELETE FROM public.nutrition_favorites WHERE adherent_id IN (a,s);
 DELETE FROM public.meals WHERE adherent_id IN (a,s);
 DELETE FROM public.personal_recipes WHERE adherent_id IN (a,s);
 DELETE FROM public.nutrition_goals WHERE adherent_id IN (a,s);
 DELETE FROM public.health_measurement_shares WHERE adherent_id IN (a,s);
 DELETE FROM public.health_item_shares WHERE item_id IN (SELECT id FROM public.health_items WHERE adherent_id IN (a,s));
 DELETE FROM public.health_nutrition_shares WHERE adherent_id IN (a,s);
 DELETE FROM public.health_history WHERE adherent_id IN (a,s);
 DELETE FROM public.health_items WHERE adherent_id IN (a,s);
 DELETE FROM public.health_records WHERE adherent_id IN (a,s);
 DELETE FROM public.weekly_goals WHERE adherent_id IN (a,s);
 DELETE FROM public.coach_assignments WHERE member_id IN (a,s);
END $clean$;
COMMIT;
