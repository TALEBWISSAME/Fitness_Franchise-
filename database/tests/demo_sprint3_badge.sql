-- Demo only: each run adds ONE fictitious completed session for this test account.
-- Requires badges_completion_fixture.sql and the test backend completion flag.
DO $$ BEGIN
    IF current_database() <> 'health_test' THEN RAISE EXCEPTION 'Only health_test is allowed'; END IF;
    IF NOT EXISTS (SELECT 1 FROM adherents WHERE email='demo-sprint3@example.test') THEN
        RAISE EXCEPTION 'Create demo-sprint3@example.test in the isolated application first';
    END IF;
END $$;
INSERT INTO public.activities(adherent_id,equipment_type,duration_minutes,distance_km,date,completed_at)
SELECT id,'TREADMILL',20,1,CURRENT_TIMESTAMP-interval '1 day',CURRENT_TIMESTAMP-interval '1 hour'
FROM public.adherents WHERE email='demo-sprint3@example.test';
