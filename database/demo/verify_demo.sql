-- Read-only verification after seed_demo.sql.
WITH owners AS (
 SELECT adam_id AS id,'Adam'::text AS name FROM public.demo_seed_registry WHERE seed_key='fitness-franchise-defense-v1'
 UNION ALL
 SELECT sarah_id,'Sarah' FROM public.demo_seed_registry WHERE seed_key='fitness-franchise-defense-v1'
)
SELECT o.name,
 (SELECT count(*) FROM public.adherents a WHERE a.id=o.id AND a.role='MEMBER' AND NOT a.blocked) AS active_member,
 (SELECT confirmed_at IS NOT NULL FROM public.email_confirmations e WHERE e.adherent_id=o.id) AS email_confirmed,
 (SELECT count(*) FROM public.coach_assignments ca WHERE ca.member_id=o.id) AS coach_assignments,
 (SELECT count(*) FROM public.training_programs p WHERE p.member_id=o.id) AS programs,
 (SELECT count(*) FROM public.training_programs p WHERE p.member_id=o.id AND p.scheduled_date<CURRENT_DATE) AS past_programs,
 (SELECT count(*) FROM public.training_programs p WHERE p.member_id=o.id AND p.scheduled_date>CURRENT_DATE) AS upcoming_programs,
 (SELECT count(*) FROM public.training_results r JOIN public.training_exercises e ON e.id=r.exercise_id JOIN public.training_programs p ON p.id=e.program_id WHERE p.member_id=o.id AND r.completed) AS completed_exercises,
 (SELECT count(*) FROM public.activities a WHERE a.adherent_id=o.id) AS equipment_sessions,
 (SELECT count(*) FROM public.activity_stats s JOIN public.activities a ON a.id=s.activity_id WHERE a.adherent_id=o.id) AS performance_points,
 (SELECT count(*) FROM public.health_history h WHERE h.adherent_id=o.id) AS health_events,
 (SELECT count(*) FROM public.health_items h WHERE h.adherent_id=o.id) AS health_items,
 (SELECT count(*) FROM public.meals m WHERE m.adherent_id=o.id) AS meals,
 (SELECT count(*) FROM public.personal_recipes r WHERE r.adherent_id=o.id) AS recipes,
 (SELECT count(*) FROM public.sport_badges b WHERE b.adherent_id=o.id) AS badges
FROM owners o ORDER BY o.name;

SELECT a.email,c.email AS assigned_coach,ca.assigned_at
FROM public.demo_seed_registry d
JOIN public.coach_assignments ca ON ca.member_id IN (d.adam_id,d.sarah_id)
JOIN public.adherents a ON a.id=ca.member_id
JOIN public.adherents c ON c.id=ca.coach_id
WHERE d.seed_key='fitness-franchise-defense-v1' ORDER BY a.email;

SELECT m.email, f.field AS shared_measurement
FROM public.health_measurement_shares f
JOIN public.demo_seed_registry d ON f.adherent_id IN (d.adam_id,d.sarah_id)
JOIN public.adherents m ON m.id=f.adherent_id
ORDER BY m.email,f.field;

SELECT email,display_name,role,blocked,
 (SELECT confirmed_at IS NOT NULL FROM public.email_confirmations e WHERE e.adherent_id=a.id) AS confirmed
FROM public.adherents a WHERE lower(email) IN ('adam@fitness.example','sarah@fitness.example')
ORDER BY email;
