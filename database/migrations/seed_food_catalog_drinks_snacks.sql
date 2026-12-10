-- After existing food catalogue seeds. Run as schema owner after approval.
-- Additive, re-runnable; existing foods and meal snapshots are never overwritten.
-- USDA SR28 SHA256: 8308fd1d224ef1e5331093748007180da01a7ac713cbac6a1f5bc2a03e1ee70a
-- Per 100 g edible portion, nutrients 208 / 203 / 205 / 204. Unknowns stay NULL.
BEGIN;
INSERT INTO public.food_catalog(id,name,state,calories,protein,carbs,fat,source,source_url) VALUES
(14209,'Café filtre infusé non sucré',NULL,1,0.12,0.00,0.02,'USDA SR28 (2015), NDB 14209 - Beverages, coffee, brewed, prepared with tap water','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(14411,'Eau potable du robinet',NULL,0,0.00,0.00,0.00,'USDA SR28 (2015), NDB 14411 - Beverages, water, tap, drinking','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9150,'Citron, pulpe sans peau','cru',29,1.10,9.32,0.30,'USDA SR28 (2015), NDB 09150 - Lemons, raw, without peel','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(28295,'Tortilla complète prête à réchauffer',NULL,310,9.76,45.89,9.76,'USDA SR28 (2015), NDB 28295 - Tortillas, ready-to-bake or -fry, whole wheat','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip')
ON CONFLICT (id) DO NOTHING;
COMMIT;
