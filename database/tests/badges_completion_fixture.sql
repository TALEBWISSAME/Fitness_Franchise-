-- TEST DATABASE ONLY. This simulates the completion event missing in the current project.
-- Never apply this to fitness_franchise or include it in the production migration order.
DO $$ BEGIN
    IF current_database() <> 'health_test' THEN RAISE EXCEPTION 'Only health_test is allowed'; END IF;
END $$;
ALTER TABLE public.activities ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
