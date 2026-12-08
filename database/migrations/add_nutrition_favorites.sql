-- Run as schema owner after add_personal_recipes.sql. No meal history is changed.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nutrition_favorites (
    adherent_id BIGINT NOT NULL REFERENCES public.adherents(id) ON DELETE CASCADE,
    recipe_id VARCHAR(60) NOT NULL,
    personal_recipe_id BIGINT REFERENCES public.personal_recipes(id) ON DELETE CASCADE,
    PRIMARY KEY (adherent_id, recipe_id),
    CHECK ((personal_recipe_id IS NULL AND recipe_id NOT LIKE 'personal-%')
        OR (personal_recipe_id IS NOT NULL AND recipe_id = 'personal-' || personal_recipe_id::text))
);
CREATE INDEX IF NOT EXISTS nutrition_favorites_personal_idx ON public.nutrition_favorites(personal_recipe_id);
GRANT SELECT, INSERT, DELETE ON public.nutrition_favorites TO fitness_app;
COMMIT;
