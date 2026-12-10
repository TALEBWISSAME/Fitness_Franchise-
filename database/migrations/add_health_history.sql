-- Apply as the health table owner, after add_health_record.sql.
-- No backfill: only future actual changes are recorded. Original data is preserved.
BEGIN;
CREATE TABLE IF NOT EXISTS public.health_history (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
 occurred_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
 subject VARCHAR(20) NOT NULL CHECK(subject IN ('MEASUREMENTS','INJURY','ALLERGY','LIMITATION')),
 action VARCHAR(10) NOT NULL CHECK(action IN ('INSERT','UPDATE','DELETE')),
 before_data JSONB,
 after_data JSONB
);
CREATE INDEX IF NOT EXISTS health_history_owner_date_idx ON public.health_history(adherent_id,occurred_at DESC,id DESC);
CREATE OR REPLACE FUNCTION public.capture_health_history() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $function$
DECLARE previous JSONB; following JSONB; account_id BIGINT; category TEXT;
BEGIN
 IF TG_OP <> 'INSERT' THEN previous=to_jsonb(OLD); END IF;
 IF TG_OP <> 'DELETE' THEN following=to_jsonb(NEW); END IF;
 IF TG_OP='UPDATE' AND previous=following THEN RETURN NEW; END IF;
 account_id=COALESCE((following->>'adherent_id')::BIGINT,(previous->>'adherent_id')::BIGINT);
 -- Do not retain medical data when its owning account is deleted.
 IF NOT EXISTS(SELECT 1 FROM public.adherents WHERE id=account_id) THEN RETURN NULL; END IF;
 category=CASE WHEN TG_TABLE_NAME='health_records' THEN 'MEASUREMENTS' ELSE COALESCE(following->>'category',previous->>'category') END;
 INSERT INTO public.health_history(adherent_id,subject,action,before_data,after_data)
 VALUES(account_id,category,TG_OP,previous-'adherent_id'-'id',following-'adherent_id'-'id');
 RETURN NULL;
END
$function$;
REVOKE ALL ON FUNCTION public.capture_health_history() FROM PUBLIC;
DROP TRIGGER IF EXISTS health_records_history ON public.health_records;
CREATE TRIGGER health_records_history AFTER INSERT OR UPDATE OR DELETE ON public.health_records FOR EACH ROW EXECUTE FUNCTION public.capture_health_history();
DROP TRIGGER IF EXISTS health_items_history ON public.health_items;
CREATE TRIGGER health_items_history AFTER INSERT OR UPDATE OR DELETE ON public.health_items FOR EACH ROW EXECUTE FUNCTION public.capture_health_history();
GRANT SELECT ON public.health_history TO fitness_app;
COMMIT;
