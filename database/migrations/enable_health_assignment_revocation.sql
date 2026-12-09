-- SPECIFIC APPROVAL REQUIRED BEFORE EXECUTING, including on the isolated DB.
-- After add_coach_assignments.sql and add_health_sharing.sql. Run as schema owner.
-- Changes only health consent state when the existing coaching assignment changes.
-- No account, health record, meal, training program or exercise is modified.
BEGIN;
CREATE OR REPLACE FUNCTION public.revoke_health_shares_on_assignment_change()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $health_revoke$
BEGIN
 IF TG_OP='UPDATE' AND NEW.member_id=OLD.member_id AND NEW.coach_id=OLD.coach_id THEN
  RETURN NEW;
 END IF;
 DELETE FROM public.health_measurement_shares WHERE adherent_id=OLD.member_id AND coach_id=OLD.coach_id;
 DELETE FROM public.health_item_shares s USING public.health_items i
  WHERE s.item_id=i.id AND i.adherent_id=OLD.member_id AND s.coach_id=OLD.coach_id;
 DELETE FROM public.health_nutrition_shares WHERE adherent_id=OLD.member_id AND coach_id=OLD.coach_id;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END
$health_revoke$;
-- Re-runnable without a time window in which the old trigger is absent.
CREATE OR REPLACE TRIGGER health_assignment_revocation
 AFTER UPDATE OF member_id,coach_id OR DELETE ON public.coach_assignments
 FOR EACH ROW EXECUTE FUNCTION public.revoke_health_shares_on_assignment_change();
COMMIT;
