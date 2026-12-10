-- After seed_food_catalog.sql and seed_food_catalog_common.sql. Run as schema owner.
-- Additive, re-runnable: existing IDs and historical snapshots are never overwritten.
-- USDA SR28 archive SHA256: 8308fd1d224ef1e5331093748007180da01a7ac713cbac6a1f5bc2a03e1ee70a
-- Per 100 g edible portion. Nutrients 208 kcal, 203 protein, 205 carbs, 204 fat.
-- ID 1000001 is explicitly internal and has no invented USDA nutrient values.
BEGIN;
INSERT INTO public.food_catalog(id,name,state,calories,protein,carbs,fat,source,source_url) VALUES
(18075,'Pain complet du commerce',NULL,252,12.45,42.71,3.50,'USDA SR28 (2015), NDB 18075 - Bread, whole-wheat, commercially prepared','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9037,'Avocat, pulpe','cru',160,2.00,8.53,14.66,'USDA SR28 (2015), NDB 09037 - Avocados, raw, all commercial varieties','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(12061,'Amandes',NULL,579,21.15,21.55,49.93,'USDA SR28 (2015), NDB 12061 - Nuts, almonds','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(19296,'Miel',NULL,304,0.30,82.40,0.00,'USDA SR28 (2015), NDB 19296 - Honey','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(4053,'Huile d’olive',NULL,884,0.00,0.00,100.00,'USDA SR28 (2015), NDB 04053 - Oil, olive, salad or cooking','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9087,'Dattes Deglet Noor',NULL,282,2.45,75.03,0.39,'USDA SR28 (2015), NDB 09087 - Dates, deglet noor','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(16398,'Beurre de cacahuète lisse sans sel',NULL,598,22.21,22.31,51.36,'USDA SR28 (2015), NDB 16398 - Peanut butter, smooth style, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(1000001,'Fromage blanc nature',NULL,NULL,NULL,NULL,NULL,'Valeurs non renseignées — aucune référence USDA SR28 équivalente vérifiée','https://fdc.nal.usda.gov/download-datasets/')
ON CONFLICT (id) DO NOTHING;
COMMIT;
