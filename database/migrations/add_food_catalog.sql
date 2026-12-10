-- After extend_meal_nutrition.sql. Run as schema owner.
BEGIN;
CREATE TABLE IF NOT EXISTS public.food_catalog (
    id BIGINT PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    state VARCHAR(40),
    recipe_key VARCHAR(40) UNIQUE,
    calories NUMERIC(12,4) CHECK (calories >= 0),
    protein NUMERIC(12,4) CHECK (protein >= 0),
    carbs NUMERIC(12,4) CHECK (carbs >= 0),
    fat NUMERIC(12,4) CHECK (fat >= 0),
    source TEXT NOT NULL,
    source_url TEXT NOT NULL
);
GRANT SELECT ON public.food_catalog TO fitness_app;
COMMIT;
