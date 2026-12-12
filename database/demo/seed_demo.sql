-- Fitness Franchise demo seed. Run against fitness_franchise as schema owner.
-- BCrypt hashes generated with the application's new BCryptPasswordEncoder().
-- Dedicated demo accounts only; SMTP is never called.
BEGIN;
CREATE TABLE IF NOT EXISTS public.demo_seed_registry (
  seed_key VARCHAR(60) PRIMARY KEY,
  adam_id BIGINT NOT NULL REFERENCES public.adherents(id),
  sarah_id BIGINT NOT NULL REFERENCES public.adherents(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
DO $guard$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.demo_seed_registry WHERE seed_key='fitness-franchise-defense-v1')
 AND EXISTS (SELECT 1 FROM public.adherents WHERE lower(email) IN ('adam@fitness.example','sarah@fitness.example')) THEN
   RAISE EXCEPTION 'A demo email already exists without the seed registry; aborting to protect that account';
 END IF;
END $guard$;
-- The cleanup below is restricted to the two dedicated accounts recorded by this seeder.
DO $clean$
DECLARE a BIGINT; s BIGINT;
BEGIN
 SELECT adam_id,sarah_id INTO a,s FROM public.demo_seed_registry WHERE seed_key='fitness-franchise-defense-v1';
 IF a IS NOT NULL AND s IS NOT NULL THEN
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
 END IF;
END $clean$;
INSERT INTO public.adherents(display_name,email,password_hash,role,created_at,first_name,last_name,blocked,access_version,city,gender,sport_objective)
VALUES ('Adam Martin','adam@fitness.example','$2a$10$JxgQATN1T0dyrRGaFgehZOyzeJAOVAdKMAA1r0K.jaHxqVArxQrSG','MEMBER',CURRENT_TIMESTAMP-INTERVAL '90 days','Adam','Martin',FALSE,0,'Paris','Homme','Renforcement musculaire')
ON CONFLICT ((lower(email))) DO UPDATE SET password_hash=EXCLUDED.password_hash,display_name=EXCLUDED.display_name,role='MEMBER',blocked=FALSE,first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,sport_objective=EXCLUDED.sport_objective;
INSERT INTO public.adherents(display_name,email,password_hash,role,created_at,first_name,last_name,blocked,access_version,city,gender,sport_objective)
VALUES ('Sarah Laurent','sarah@fitness.example','$2a$10$qSoTdZ3OC4etnE53nQXeC.LVGZjk/HtvCtJnR3ov3RgljKg.ZroZ2','MEMBER',CURRENT_TIMESTAMP-INTERVAL '30 days','Sarah','Laurent',FALSE,0,'Paris','Femme','Remise en forme')
ON CONFLICT ((lower(email))) DO UPDATE SET password_hash=EXCLUDED.password_hash,display_name=EXCLUDED.display_name,role='MEMBER',blocked=FALSE,first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,sport_objective=EXCLUDED.sport_objective;
INSERT INTO public.email_confirmations(adherent_id,token_hash,expires_at,confirmed_at)
SELECT id,NULL,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM public.adherents WHERE lower(email) IN ('adam@fitness.example','sarah@fitness.example')
ON CONFLICT(adherent_id) DO UPDATE SET token_hash=NULL,expires_at=CURRENT_TIMESTAMP,confirmed_at=CURRENT_TIMESTAMP;
INSERT INTO public.demo_seed_registry(seed_key,adam_id,sarah_id)
SELECT 'fitness-franchise-defense-v1',
 (SELECT id FROM public.adherents WHERE lower(email)='adam@fitness.example'),
 (SELECT id FROM public.adherents WHERE lower(email)='sarah@fitness.example')
ON CONFLICT(seed_key) DO UPDATE SET adam_id=EXCLUDED.adam_id,sarah_id=EXCLUDED.sarah_id,created_at=CURRENT_TIMESTAMP;
DO $seed$
DECLARE
 adam BIGINT; sarah BIGINT; coach_a BIGINT; coach_s BIGINT; i INTEGER;
 r RECORD; pid BIGINT; eid BIGINT; aid BIGINT; sid BIGINT; w INTEGER;
 d DATE; h RECORD; item_id BIGINT; eq RECORD; prog_title TEXT;
BEGIN
 SELECT adam_id,sarah_id INTO adam,sarah FROM public.demo_seed_registry WHERE seed_key='fitness-franchise-defense-v1';
 SELECT id INTO coach_a FROM public.adherents WHERE role='COACH' AND blocked=FALSE ORDER BY (email='coach@fitness.fr') DESC,id LIMIT 1;
 SELECT id INTO coach_s FROM public.adherents WHERE role='COACH' AND blocked=FALSE AND id<>coach_a ORDER BY id LIMIT 1;
 IF coach_a IS NULL OR coach_s IS NULL THEN RAISE EXCEPTION 'Two active existing coaches are required for the demo assignments'; END IF;
 SELECT id,type INTO eq FROM public.equipments WHERE type IN ('ELLIPTICAL','TREADMILL','BIKE','ROWING') ORDER BY id LIMIT 1;
 IF eq.id IS NULL THEN RAISE EXCEPTION 'No suitable cardio equipment exists'; END IF;
 INSERT INTO public.coach_assignments(member_id,coach_id) VALUES (adam,coach_a),(sarah,coach_s)
 ON CONFLICT(member_id) DO UPDATE SET coach_id=EXCLUDED.coach_id,assigned_at=CURRENT_TIMESTAMP;

 -- 90 days Adam, 30 days Sarah: completed training programs, exercise results,
 -- canonical workout sessions and equipment-linked activity statistics.
 FOR r IN
   SELECT x.member_id,x.coach_id,x.gen_day::date AS workout_day,
          row_number() OVER(PARTITION BY x.member_id ORDER BY x.gen_day)::int AS seq,
         x.display_name
  FROM (
    SELECT adam member_id,coach_a coach_id,gen_day, 'Adam' display_name
    FROM generate_series(CURRENT_DATE-89,CURRENT_DATE-1,INTERVAL '1 day') AS dates(gen_day)
    WHERE extract(isodow FROM gen_day) IN (1,3,6)
   UNION ALL
    SELECT sarah,coach_s,gen_day,'Sarah'
    FROM generate_series(CURRENT_DATE-29,CURRENT_DATE-1,INTERVAL '1 day') AS dates(gen_day)
    WHERE extract(isodow FROM gen_day) IN (2,5)
  ) x ORDER BY x.member_id,x.gen_day
 LOOP
   w:=r.seq-1;
   prog_title:=CASE WHEN r.display_name='Adam' THEN 'Force progressive — semaine '||CEIL(r.seq/3.0)::int ELSE 'Remise en forme — séance '||r.seq END;
   INSERT INTO public.training_programs(coach_id,member_id,title,scheduled_date,notes)
   VALUES(r.coach_id,r.member_id,prog_title,r.workout_day,
     CASE WHEN r.display_name='Adam' THEN 'Objectif démonstration : prise de masse, progression technique et récupération.' ELSE 'Programme débutant : reprise progressive, mobilité et régularité.' END)
   RETURNING id INTO pid;
   FOR i IN 1..3 LOOP
     INSERT INTO public.training_exercises(program_id,position,name,sets,repetitions,weight_kg)
     VALUES(pid,i-1,
       (ARRAY['Squat guidé','Développé poitrine','Tirage horizontal'])[i],
       3,CASE WHEN r.display_name='Adam' THEN 10 ELSE 12 END,
       (CASE WHEN r.display_name='Adam' THEN 25 ELSE 8 END + w*(CASE WHEN r.display_name='Adam' THEN 0.8 ELSE 0.25 END) + i*2)::numeric(6,2))
     RETURNING id INTO eid;
     INSERT INTO public.training_results(exercise_id,completed,sets,repetitions,weight_kg,performed_date)
     SELECT eid,TRUE,3,CASE WHEN r.display_name='Adam' THEN 10 ELSE 12 END,
       weight_kg,r.workout_day FROM public.training_exercises WHERE id=eid;
   END LOOP;
   INSERT INTO public.activities(equipment_type,equipment_id,duration_minutes,distance_km,date,adherent_id)
   VALUES(eq.type,eq.id,CASE WHEN r.display_name='Adam' THEN 55 ELSE 40 END,3.2,
     (r.workout_day+TIME '18:30')::timestamp,r.member_id) RETURNING id INTO aid;
   INSERT INTO public.activity_stats(activity_id,elapsed_seconds,speed,distance_km)
   VALUES(aid,0,5.4,0),(aid,1200,5.8,1.8),(aid,2400,6.1,3.2);
   INSERT INTO public.badge_sessions(adherent_id,status,performed_date,completed_at)
   VALUES(r.member_id,'COMPLETED',r.workout_day,(r.workout_day+TIME '19:30') AT TIME ZONE 'Europe/Paris')
   RETURNING id INTO sid;
   INSERT INTO public.badge_session_activities(activity_id,session_id) VALUES(aid,sid);
   INSERT INTO public.badge_session_programs(program_id,session_id) VALUES(pid,sid);
 END LOOP;

 -- Future programs remain scheduled, without a fabricated completion/result.
 FOR r IN
   SELECT x.member_id,x.coach_id,x.gen_day::date AS workout_day,x.display_name
  FROM (
    SELECT adam member_id,coach_a coach_id,gen_day,'Adam' display_name
    FROM generate_series(CURRENT_DATE+1,CURRENT_DATE+28,INTERVAL '1 day') AS dates(gen_day) WHERE extract(isodow FROM gen_day) IN (2,5)
   UNION ALL
    SELECT sarah,coach_s,gen_day,'Sarah'
    FROM generate_series(CURRENT_DATE+1,CURRENT_DATE+28,INTERVAL '1 day') AS dates(gen_day) WHERE extract(isodow FROM gen_day) IN (3,6)
   ) x ORDER BY x.member_id,x.gen_day
 LOOP
   INSERT INTO public.training_programs(coach_id,member_id,title,scheduled_date,notes)
   VALUES(r.coach_id,r.member_id,'À venir — '||r.display_name||' — '||to_char(r.workout_day,'DD/MM'),
     r.workout_day,'Séance planifiée par le coach pour la démonstration.')
   RETURNING id INTO pid;
   FOR i IN 1..3 LOOP
    INSERT INTO public.training_exercises(program_id,position,name,sets,repetitions,weight_kg)
    VALUES(pid,i-1,(ARRAY['Échauffement cardio','Renforcement guidé','Retour au calme'])[i],3,12,
     CASE WHEN r.display_name='Adam' THEN 20 ELSE 7 END);
   END LOOP;
 END LOOP;

 -- Only grant the explicitly listed shares. Sarah keeps her medical items private.
 INSERT INTO public.health_records(adherent_id,height_cm,weight_kg) VALUES(adam,180,80),(sarah,166,74)
 ON CONFLICT(adherent_id) DO UPDATE SET height_cm=EXCLUDED.height_cm,weight_kg=EXCLUDED.weight_kg;
 -- Rebuild a dated measurement trend through the existing history trigger.
  FOR h IN SELECT adam AS owner, seq.i, 80+seq.i*0.35 AS weight, CURRENT_DATE-89+seq.i*17 AS measure_day FROM generate_series(0,5) AS seq(i)
          UNION ALL
           SELECT sarah,seq.i,74-seq.i*0.5,CURRENT_DATE-29+seq.i*9 FROM generate_series(0,3) AS seq(i)
 LOOP
  UPDATE public.health_records SET weight_kg=h.weight WHERE adherent_id=h.owner;
  UPDATE public.health_history SET occurred_at=(h.measure_day+TIME '09:00') AT TIME ZONE 'Europe/Paris'
   WHERE id=(SELECT max(id) FROM public.health_history WHERE adherent_id=h.owner) AND subject='MEASUREMENTS';
 END LOOP;
 INSERT INTO public.health_items(adherent_id,category,description) VALUES
  (adam,'INJURY','Entorse légère de cheville, ancienne et résolue — information fictive de démonstration.'),
  (adam,'LIMITATION','Éviter temporairement les impacts intenses — exemple fictif.'),
  (sarah,'ALLERGY','Allergie fictive aux noisettes — donnée de démonstration, sans valeur médicale réelle.'),
  (sarah,'LIMITATION','Débutante : privilégier les exercices à faible impact — indication fictive.');
 -- Health history inserts above are re-dated to demonstrate the 90/30-day timeline.
 UPDATE public.health_history SET occurred_at=CURRENT_TIMESTAMP-INTERVAL '88 days'
  WHERE id=(SELECT min(id) FROM public.health_history WHERE adherent_id=adam AND subject='INJURY');
 UPDATE public.health_history SET occurred_at=CURRENT_TIMESTAMP-INTERVAL '26 days'
  WHERE id=(SELECT max(id) FROM public.health_history WHERE adherent_id=sarah AND subject='ALLERGY');
 INSERT INTO public.health_measurement_shares(adherent_id,coach_id,field) VALUES
  (adam,coach_a,'heightCm'),(adam,coach_a,'weightKg'),(sarah,coach_s,'weightKg');
 INSERT INTO public.health_item_shares(item_id,coach_id)
 SELECT i.id,coach_a FROM public.health_items i WHERE i.adherent_id=adam AND i.category='INJURY';
 INSERT INTO public.health_nutrition_shares(adherent_id,coach_id,field) VALUES
  (adam,coach_a,'calories'),(adam,coach_a,'goals'),(adam,coach_a,'history'),
  (sarah,coach_s,'calories');

 INSERT INTO public.nutrition_goals(adherent_id,calories,protein,carbs,fat) VALUES
  (adam,2900,150,360,85),(sarah,2100,105,250,70)
 ON CONFLICT(adherent_id) DO UPDATE SET calories=EXCLUDED.calories,protein=EXCLUDED.protein,carbs=EXCLUDED.carbs,fat=EXCLUDED.fat;

 -- Personal recipes and favorites use the existing food catalogue snapshots.
 INSERT INTO public.personal_recipes(adherent_id,name,portions,foods,instructions,description,category,minutes)
 VALUES
 (adam,'Bol énergie avoine et banane',1,
  (SELECT jsonb_agg(jsonb_build_object('name',f.name,'grams',CASE f.id WHEN 8120 THEN 60 ELSE 120 END,'calories',f.calories,'protein',f.protein,'carbs',f.carbs,'fat',f.fat,'foodId',f.id,'snapshotId','demo-'||f.id,'source',f.source,'sourceUrl',f.source_url) ORDER BY f.id) FROM public.food_catalog f WHERE f.id IN (8120,9040)),
  'Mélanger les flocons avec le lait puis ajouter la banane.','Petit déjeuner riche en énergie.','BREAKFAST',10),
 (sarah,'Assiette poulet et quinoa',1,
  (SELECT jsonb_agg(jsonb_build_object('name',f.name,'grams',120,'calories',f.calories,'protein',f.protein,'carbs',f.carbs,'fat',f.fat,'foodId',f.id,'snapshotId','demo-'||f.id,'source',f.source,'sourceUrl',f.source_url) ORDER BY f.id) FROM public.food_catalog f WHERE f.id IN (5064,20137)),
  'Cuire le poulet et servir avec le quinoa.','Recette simple pour débuter.','LUNCH',25);
 INSERT INTO public.nutrition_favorites(adherent_id,recipe_id,personal_recipe_id)
 SELECT p.adherent_id,'personal-'||p.id,p.id FROM public.personal_recipes p WHERE p.adherent_id IN (adam,sarah);
 INSERT INTO public.nutrition_favorites(adherent_id,recipe_id,personal_recipe_id) VALUES(adam,'porridge',NULL),(sarah,'omelette',NULL);

 -- Three meals/day across each member's demonstration window, backed by catalogue data.
 FOR r IN
   SELECT z.owner,z.meal_day::date AS meal_day,z.meal_type,z.foods,z.label
  FROM (
    SELECT a.id owner,dates.gen_day AS meal_day,mt.meal_type,
    CASE mt.meal_type WHEN 'BREAKFAST' THEN ARRAY[8120,9040]::bigint[]
     WHEN 'LUNCH' THEN ARRAY[5064,20137]::bigint[] WHEN 'DINNER' THEN ARRAY[1123,11365]::bigint[]
     ELSE ARRAY[9040,1211]::bigint[] END foods,
    CASE mt.meal_type WHEN 'BREAKFAST' THEN 'Petit déjeuner équilibré'
     WHEN 'LUNCH' THEN 'Déjeuner complet' WHEN 'DINNER' THEN 'Dîner récupération' ELSE 'Collation' END label
   FROM public.adherents a
    CROSS JOIN LATERAL generate_series(CURRENT_DATE-89,CURRENT_DATE,INTERVAL '1 day') AS dates(gen_day)
   CROSS JOIN (VALUES('BREAKFAST'),('LUNCH'),('DINNER')) mt(meal_type)
   WHERE lower(a.email)='adam@fitness.example'
   UNION ALL
    SELECT a.id,dates.gen_day,mt.meal_type,
    CASE mt.meal_type WHEN 'BREAKFAST' THEN ARRAY[8120,9040]::bigint[]
     WHEN 'LUNCH' THEN ARRAY[5064,20137]::bigint[] ELSE ARRAY[1123,11365]::bigint[] END,
    CASE mt.meal_type WHEN 'BREAKFAST' THEN 'Petit déjeuner équilibré'
      WHEN 'LUNCH' THEN 'Déjeuner complet' ELSE 'Dîner récupération' END
   FROM public.adherents a
    CROSS JOIN LATERAL generate_series(CURRENT_DATE-29,CURRENT_DATE,INTERVAL '1 day') AS dates(gen_day)
   CROSS JOIN (VALUES('BREAKFAST'),('LUNCH'),('DINNER')) mt(meal_type)
   WHERE lower(a.email)='sarah@fitness.example'
  ) z
 LOOP
   INSERT INTO public.meals(adherent_id,name,meal_type,meal_date,portions,foods,consumed_portions)
   VALUES(r.owner,r.label,r.meal_type,r.meal_day,1,
    (SELECT jsonb_agg(jsonb_build_object('name',f.name,'grams',CASE WHEN f.id IN (8120,5064,1123) THEN 120 ELSE 160 END,
      'calories',f.calories,'protein',f.protein,'carbs',f.carbs,'fat',f.fat,'foodId',f.id,
      'snapshotId','demo-'||f.id||'-'||r.meal_day,'source',f.source,'sourceUrl',f.source_url) ORDER BY f.id)
     FROM public.food_catalog f WHERE f.id=ANY(r.foods)),1);
 END LOOP;

 -- Weekly goals give the activity dashboard a meaningful target trend.
 INSERT INTO public.weekly_goals(adherent_id,week_start,target_sessions,target_duration_minutes)
  SELECT adam,weeks.week_start::date,3,165 FROM generate_series(date_trunc('week',CURRENT_DATE-84)::date,CURRENT_DATE,INTERVAL '7 days') AS weeks(week_start)
 ON CONFLICT(adherent_id,week_start) DO UPDATE SET target_sessions=EXCLUDED.target_sessions,target_duration_minutes=EXCLUDED.target_duration_minutes;
 INSERT INTO public.weekly_goals(adherent_id,week_start,target_sessions,target_duration_minutes)
  SELECT sarah,weeks.week_start::date,2,80 FROM generate_series(date_trunc('week',CURRENT_DATE-28)::date,CURRENT_DATE,INTERVAL '7 days') AS weeks(week_start)
 ON CONFLICT(adherent_id,week_start) DO UPDATE SET target_sessions=EXCLUDED.target_sessions,target_duration_minutes=EXCLUDED.target_duration_minutes;
END $seed$;

-- Award only badges whose canonical completed-session thresholds are met.
INSERT INTO public.sport_badges(adherent_id,badge_code,acquired_at)
SELECT bs.adherent_id, t.badge_code,
       (array_agg(bs.completed_at ORDER BY bs.performed_date,bs.id))[t.threshold] AS earned_at
FROM public.badge_sessions bs
CROSS JOIN (VALUES('FIRST_WORKOUT',1),('ON_TRACK',5),('TEN_WORKOUTS',10)) t(badge_code,threshold)
WHERE bs.adherent_id IN (SELECT adam_id FROM public.demo_seed_registry WHERE seed_key='fitness-franchise-defense-v1')
   OR bs.adherent_id IN (SELECT sarah_id FROM public.demo_seed_registry WHERE seed_key='fitness-franchise-defense-v1')
GROUP BY bs.adherent_id,t.badge_code,t.threshold
HAVING count(*) FILTER(WHERE bs.status='COMPLETED' AND bs.completed_at<=CURRENT_TIMESTAMP AND bs.performed_date<=(CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Paris')::date)>=t.threshold
ON CONFLICT(adherent_id,badge_code) DO UPDATE SET acquired_at=EXCLUDED.acquired_at;
COMMIT;

