-- Health-owned consent tables only. After add_health_record.sql / Sprint 2 accounts.
-- Does not alter coach_members. No permissions are granted to any coach by this migration.
BEGIN;
CREATE TABLE IF NOT EXISTS public.health_measurement_shares (
 adherent_id BIGINT NOT NULL REFERENCES public.health_records(adherent_id) ON DELETE CASCADE,
 coach_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
 field VARCHAR(20) NOT NULL CHECK(field IN ('heightCm','weightKg')),
 granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(adherent_id,coach_id,field)
);
CREATE TABLE IF NOT EXISTS public.health_item_shares (
 item_id BIGINT NOT NULL REFERENCES public.health_items(id) ON DELETE CASCADE,
 coach_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
 granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(item_id,coach_id)
);
CREATE TABLE IF NOT EXISTS public.health_nutrition_shares (
 adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
 coach_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
 field VARCHAR(20) NOT NULL CHECK(field IN ('calories','protein','carbs','fat','goals','history')),
 granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(adherent_id,coach_id,field)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.health_measurement_shares,public.health_item_shares,public.health_nutrition_shares TO fitness_app;
COMMIT;
