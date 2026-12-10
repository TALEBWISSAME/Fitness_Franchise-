-- Run after seed_food_catalog.sql. Re-runnable: existing IDs are never overwritten.
-- Source: USDA Standard Reference 28 (2015), FOOD_DES.txt / NUT_DATA.txt.
-- Archive SHA256: 8308fd1d224ef1e5331093748007180da01a7ac713cbac6a1f5bc2a03e1ee70a
-- 208 kcal, 203 protein, 205 carbohydrate by difference (includes fibre), 204 total fat.
-- Per 100 g edible portion, not per serving. Missing records stay NULL, true zero stays 0.
-- Different preparation states have distinct official NDB identifiers.
BEGIN;
INSERT INTO public.food_catalog(id,name,state,calories,protein,carbs,fat,source,source_url) VALUES
(20035,'Quinoa','cru',368,14.12,64.16,6.07,'USDA SR28 (2015), NDB 20035 - Quinoa, uncooked','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(20137,'Quinoa bouilli','cuit',120,4.40,21.30,1.92,'USDA SR28 (2015), NDB 20137 - Quinoa, cooked','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(20421,'Pâtes non enrichies, sans sel','cuit',158,5.80,30.86,0.93,'USDA SR28 (2015), NDB 20421 - Pasta, cooked, unenriched, without added salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11352,'Pomme de terre avec peau','cru',77,2.05,17.49,0.09,'USDA SR28 (2015), NDB 11352 - Potatoes, flesh and skin, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11365,'Pomme de terre bouillie, chair sans sel','cuit',87,1.87,20.13,0.10,'USDA SR28 (2015), NDB 11365 - Potatoes, boiled, cooked in skin, flesh, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11507,'Patate douce','cru',86,1.57,20.12,0.05,'USDA SR28 (2015), NDB 11507 - Sweet potato, raw, unprepared','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(5064,'Blanc de poulet sans peau rôti','cuit',165,31.02,0.00,3.57,'USDA SR28 (2015), NDB 05064 - Chicken, broilers or fryers, breast, meat only, cooked, roasted','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(23562,'Bœuf haché 10 % de matières grasses','cru',176,20.00,0.00,10.00,'USDA SR28 (2015), NDB 23562 - Beef, ground, 90% lean meat / 10% fat, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(15076,'Saumon atlantique sauvage','cru',142,19.84,0.00,6.34,'USDA SR28 (2015), NDB 15076 - Fish, salmon, Atlantic, wild, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(15209,'Saumon atlantique sauvage, chaleur sèche','cuit',182,25.44,0.00,8.13,'USDA SR28 (2015), NDB 15209 - Fish, salmon, Atlantic, wild, cooked, dry heat','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(15121,'Thon au naturel, conserve égouttée',NULL,86,19.44,0.00,0.96,'USDA SR28 (2015), NDB 15121 - Fish, tuna, light, canned in water, drained solids','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(1129,'Œuf entier dur','cuit',155,12.58,1.12,10.61,'USDA SR28 (2015), NDB 01129 - Egg, whole, cooked, hard-boiled','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(16069,'Lentilles sèches','cru',352,24.63,63.35,1.06,'USDA SR28 (2015), NDB 16069 - Lentils, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(16070,'Lentilles bouillies sans sel','cuit',116,9.02,20.13,0.38,'USDA SR28 (2015), NDB 16070 - Lentils, mature seeds, cooked, boiled, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(16027,'Haricots rouges secs','cru',333,23.58,60.01,0.83,'USDA SR28 (2015), NDB 16027 - Beans, kidney, all types, mature seeds, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(16028,'Haricots rouges bouillis sans sel','cuit',127,8.67,22.80,0.50,'USDA SR28 (2015), NDB 16028 - Beans, kidney, all types, mature seeds, cooked, boiled, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(1116,'Yaourt nature au lait entier',NULL,61,3.47,4.66,3.25,'USDA SR28 (2015), NDB 01116 - Yogurt, plain, whole milk, 8 grams protein per 8 ounce','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(1015,'Fromage cottage 2 % de matières grasses',NULL,81,10.45,4.76,2.27,'USDA SR28 (2015), NDB 01015 - Cheese, cottage, lowfat, 2% milkfat','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9003,'Pomme avec peau','cru',52,0.26,13.81,0.17,'USDA SR28 (2015), NDB 09003 - Apples, raw, with skin','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9200,'Orange, pulpe','cru',47,0.94,11.75,0.12,'USDA SR28 (2015), NDB 09200 - Oranges, raw, all commercial varieties','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9316,'Fraise','cru',32,0.67,7.68,0.30,'USDA SR28 (2015), NDB 09316 - Strawberries, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(9252,'Poire','cru',57,0.36,15.23,0.14,'USDA SR28 (2015), NDB 09252 - Pears, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11090,'Brocoli','cru',34,2.82,6.64,0.37,'USDA SR28 (2015), NDB 11090 - Broccoli, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11091,'Brocoli bouilli égoutté sans sel','cuit',35,2.38,7.18,0.41,'USDA SR28 (2015), NDB 11091 - Broccoli, cooked, boiled, drained, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11124,'Carotte','cru',41,0.93,9.58,0.24,'USDA SR28 (2015), NDB 11124 - Carrots, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11125,'Carotte bouillie égouttée sans sel','cuit',35,0.76,8.22,0.18,'USDA SR28 (2015), NDB 11125 - Carrots, cooked, boiled, drained, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11457,'Épinards','cru',23,2.86,3.63,0.39,'USDA SR28 (2015), NDB 11457 - Spinach, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11458,'Épinards bouillis égouttés sans sel','cuit',23,2.97,3.75,0.26,'USDA SR28 (2015), NDB 11458 - Spinach, cooked, boiled, drained, without salt','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11215,'Ail','cru',149,6.36,33.06,0.50,'USDA SR28 (2015), NDB 11215 - Garlic, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip'),
(11282,'Oignon','cru',40,1.10,9.34,0.10,'USDA SR28 (2015), NDB 11282 - Onions, raw','https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip')
ON CONFLICT (id) DO NOTHING;
COMMIT;
