# Ma nutrition : photos et extension du catalogue

Travail local. Les tests utilisent uniquement des comptes et repas fictifs sur
`health_test`, PostgreSQL isolé sur le port 55433. Aucun script de cette étape
n'a été exécuté sur `fitness_franchise`.

## Appliquer dans pgAdmin

Arrêter le backend habituel avant de mettre le schéma à jour. Dans pgAdmin,
sélectionner la base locale **fitness_franchise**, ouvrir le Query Tool avec
le compte propriétaire des tables (par exemple `postgres`).

Si les migrations précédentes ont déjà été exécutées, appliquer seulement :

1. `database/migrations/add_meal_recipe.sql` : colonne nullable `recipe_id`, sans
   modification des aliments, portions ou valeurs historiques.
2. `database/migrations/seed_food_catalog_common.sql` : **30 nouveaux aliments**,
   donc 43 avec les 13 références initiales. Réexécutable : `ON CONFLICT (id) DO
   NOTHING`, sans écraser les valeurs existantes ni les instantanés des repas.
3. Redémarrer le backend avec le code actuel, depuis le terminal habituel où
   `DB_PASSWORD` est configuré, puis actualiser le frontend sur le port 5173.

Sur une installation où les étapes antérieures manquent, l'ordre complet est :
`tables.sql` → `add_meals.sql` → `extend_meal_nutrition.sql` →
`add_food_catalog.sql` → `seed_food_catalog.sql` →
`add_consumed_meal_portions.sql` → `add_meal_recipe.sql` →
`seed_food_catalog_common.sql`. Les scripts cités après `tables.sql` se trouvent
dans `database/migrations/`. Ne pas réinitialiser une base existante avec des fixtures.

Contrôle dans le Query Tool :

```sql
SELECT id, name, state, calories, protein, carbs, fat, source
FROM public.food_catalog ORDER BY name, state;
SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='meals' AND column_name='recipe_id';
```

## Source et conservation

Les 30 références proviennent du même jeu officiel **USDA SR28 (2015)** que le
catalogue initial, plutôt que de mélanger des conventions avec Ciqual.
Archive : https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip
Les codes NDB, descriptions originales, lien et empreinte SHA-256 sont conservés
dans le SQL. Les valeurs sont extraites de `NUT_DATA.txt` : 208 kcal, 203 protéines,
205 glucides par différence (fibres incluses), 204 lipides, pour 100 g comestibles.
Une référence absente reste `NULL` ; un vrai zéro reste `0`.

Féculents, viandes, poissons, œufs, légumineuses, produits laitiers, fruits et
légumes sont couverts. Cru/cuit possède des identifiants distincts : quinoa,
pomme de terre, lentilles, haricots rouges, saumon, brocoli, carotte, épinards.
La recherche s'effectue sur le catalogue chargé par l'API existante.

Le serveur calcule toujours les valeurs depuis le catalogue, puis conserve
l'instantané dans `foods`. Les valeurs consommées restent calculées avec
`portions consommées / portions préparées`. La nouvelle colonne n'intervient
dans aucun calcul. Les anciens repas sans provenance restent sans photo ; leur
nom ne sert pas à deviner une association. Une recette enregistrée après cette
étape conserve sa vignette même après changement de nom.

Les crédits et la licence des photos sont dans
`frontend/public/images/recipes/README.md`. Photos illustratives, WebP locaux,
chargement différé, vignette neutre en cas d'échec ; aucun hébergeur externe
nécessaire pendant l'utilisation de la page.

## Parcours navigateur reproductible

1. Se connecter avec un compte de test, ouvrir **Ma nutrition**, choisir une date
   réservée aux essais et noter le bilan initial.
2. **Ajouter un repas**, nom « Quinoa fictif ». Chercher **quinoa** : distinguer
   **cru** et **cuit**. Choisir cru ; seuls les grammes sont saisissables.
3. Saisir **70 g** : 257,6 kcal, 9,884 g de protéines, 44,912 g de glucides,
   4,249 g de lipides avant arrondi d'affichage. À **140 g**, les valeurs doublent :
   515,2 kcal, 19,768 g, 89,824 g, 8,498 g.
4. Préparer **2 portions**, consommer **1 portion** : le total consommé est
   **257,6 kcal**. Enregistrer puis **F5** : même repas, quantité et total.
5. Modifier les portions consommées à **0,5** : **128,8 kcal** ajoutées au bilan.
   Enregistrer puis **F5**. Supprimer le repas de test avec confirmation.
6. **Trouver une recette**, sélectionner **Riz** et **Courgette**. La carte
   « Riz à la courgette » présente une photo illustrative et reste réalisable.
   Choisir 2 portions préparées et ajouter au journal. Dans le formulaire,
   garder 1 portion consommée : **579 kcal pour le plat**, **289,5 kcal consommées**.
7. Enregistrer et faire **F5** : la vignette reste dans le journal et le bilan
   augmente de 289,5 kcal. Modifier le nom, enregistrer et recharger : vignette
   et total restent présents.
8. Vérifier un ancien repas : ses totaux ne changent pas. Une ancienne entrée
   dépourvue de données reste « Non renseigné » et le bilan est partiel.
9. Réduire la fenêtre à 375 puis 320 px : nom, portions, quatre indicateurs et
   actions restent visibles. Bloquer une requête `/images/recipes/*.webp` dans
   les outils réseau puis recharger : un bol orange remplace la photo manquante.

## Vérification effectuée

- Build et lint frontend réussis ; 68 tests Node réussis.
- Maven : 125 tests recensés, 118 réussis, 7 ignorés, aucun échec ; tests PostgreSQL
  nutrition exécutés, dont ratio 579/2, instantanés historiques et confidentialité.
- Script du catalogue exécuté deux fois en base de test : insertions 30 puis 0.
- Chromium avec React, Spring Boot à jour et PostgreSQL : parcours ci-dessus,
  modification et F5, macros quinoa, vignette après renommage, repli sur image
  manquante, ancien repas fictif à 579 kcal inchangé.

## Fichiers de cette étape

- `frontend/src/components/RecipePhoto.jsx` (nouveau), `RecipeFinder.jsx`.
- `frontend/src/pages/NutritionPage.jsx`, `NutritionPage.css`.
- `frontend/src/utils/mealNutrition.js`, `mealNutrition.test.js`.
- `frontend/public/images/recipes/` : six photos WebP et leur `README.md` de licence.
- `backend/src/main/java/com/fitnessfranchise/backend/nutrition/MealController.java`,
  `MealService.java`.
- `backend/src/test/java/com/fitnessfranchise/backend/nutrition/MealApiTest.java`,
  `MealPostgresTest.java`.
- `database/migrations/add_meal_recipe.sql`, `seed_food_catalog_common.sql`.
- `docs/tests/nutrition-photos-catalogue.md`.
