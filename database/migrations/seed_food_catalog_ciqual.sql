-- After seed_food_catalog_recipes.sql. Re-runnable; run as schema owner.
-- ANSES Ciqual 2020, food 19646: Fromage blanc nature, 3% MG environ.
-- Per 100 g edible portion, constituent codes 328 / 25000 / 31000 / 40000.
-- Official ANSES dataset: https://doi.org/10.5281/zenodo.4770600
-- XML archive SHA256 e6374c1cd241da825503c7d4f797d36e6c0f0cd4faa5e4db6f1f175a9d7b85da
-- Internal ID namespace 2000001; not a USDA ID. No historical snapshots updated.
-- The unspecified legacy fromage blanc (1000001) intentionally stays unknown.
BEGIN;
INSERT INTO public.food_catalog(id,name,state,calories,protein,carbs,fat,source,source_url)
VALUES (2000001,'Fromage blanc nature, 3% MG environ',NULL,76.9,8.03,3.46,3.26,
        'Anses, Table Ciqual 2020, aliment 19646 ; energie UE 1169/2011 ; proteines N x facteur Jones',
        'https://zenodo.org/records/4770600')
ON CONFLICT (id) DO NOTHING;
COMMIT;
