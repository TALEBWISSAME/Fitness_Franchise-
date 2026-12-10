-- USDA SR28 (2015); extracted from official FOOD_DES.txt and NUT_DATA.txt.
-- Nutrients 208 kcal, 203 protein, 205 carbohydrate by difference, 204 total fat.
-- Values per 100 g edible portion. Missing nutrient records stay NULL.
-- Archive SHA256: 8308fd1d224ef1e5331093748007180da01a7ac713cbac6a1f5bc2a03e1ee70a
BEGIN;
INSERT INTO public.food_catalog (id,name,state,recipe_key,calories,protein,carbs,fat,source,source_url) VALUES
(5062,'Blanc de poulet sans peau','cru','poulet',120,22.50,0.00,2.62,'USDA SR28 (2015), NDB 05062 - Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(20444,'Riz blanc long grain non enrichi','cru','riz',365,7.13,79.95,0.66,'USDA SR28 (2015), NDB 20444 - Rice, white, long-grain, regular, raw, unenriched','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(20445,'Riz blanc long grain non enrichi, sans sel','cuit','riz-cuit',130,2.69,28.17,0.28,'USDA SR28 (2015), NDB 20445 - Rice, white, long-grain, regular, unenriched, cooked without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11477,'Courgette avec peau','cru','courgette',17,1.21,3.11,0.32,'USDA SR28 (2015), NDB 11477 - Squash, summer, zucchini, includes skin, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11529,'Tomate rouge mûre','cru','tomate',18,0.88,3.89,0.20,'USDA SR28 (2015), NDB 11529 - Tomatoes, red, ripe, raw, year round average','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(1123,'Œuf entier frais','cru','oeuf',143,12.56,0.72,9.51,'USDA SR28 (2015), NDB 01123 - Egg, whole, raw, fresh','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(16057,'Pois chiches bouillis sans sel','cuit','pois-chiches',164,8.86,27.42,2.59,'USDA SR28 (2015), NDB 16057 - Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11205,'Concombre avec peau','cru','concombre',15,0.65,3.63,0.11,'USDA SR28 (2015), NDB 11205 - Cucumber, with peel, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(20420,'Pâtes sèches non enrichies','cru','pates',371,13.04,74.67,1.51,'USDA SR28 (2015), NDB 20420 - Pasta, dry, unenriched','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(1009,'Fromage cheddar',NULL,'fromage',404,22.87,3.09,33.31,'USDA SR28 (2015), NDB 01009 - Cheese, cheddar','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(8120,'Flocons d’avoine non enrichis','sec','avoine',379,13.15,67.70,6.52,'USDA SR28 (2015), NDB 08120 - Cereals, oats, regular and quick, not fortified, dry','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(1211,'Lait entier 3,25 %, sans vitamines ajoutées',NULL,'lait',61,3.15,4.78,3.27,'USDA SR28 (2015), NDB 01211 - Milk, whole, 3.25% milkfat, without added vitamin A and vitamin D','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9040,'Banane, pulpe','cru','banane',89,1.09,22.84,0.33,'USDA SR28 (2015), NDB 09040 - Bananas, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip')
ON CONFLICT (id) DO NOTHING;
COMMIT;
