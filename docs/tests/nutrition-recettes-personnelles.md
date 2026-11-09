# Ma nutrition : journal et recettes personnelles

## Fonctionnement

Deux vues : **Mon journal** et **Mes recettes**. La vue et la date sélectionnées
sont conservées dans l’URL après F5. Les brouillons restent disponibles lors du
passage d’une vue à l’autre tant que la page n’est pas rechargée.

Une recette personnelle contient un nom, les quantités du plat entier en grammes,
les aliments du catalogue, les portions préparées et des étapes facultatives.
Elle est privée et enregistrée dans PostgreSQL. Elle peut être modifiée,
recherchée, supprimée après confirmation et ajoutée au journal pour la date
sélectionnée. La création d’une recette seule ne modifie jamais le bilan.

La bibliothèque propose également **13 recettes locales** (six nouvelles), avec
photos illustratives et filtres petit-déjeuner/plat, végétarien, durée indicative
de 30 minutes maximum et ingrédients disponibles. Les nouveaux plats utilisent
les aliments déjà référencés. Le catalogue reste celui de 43 aliments préparé à
l’étape précédente ; aucun nouveau chiffre nutritionnel n’a été inventé ici.

Les valeurs de la recette sont calculées côté serveur à partir du catalogue et
conservées avec leurs références. L’ajout au journal copie les instantanés de la
recette détenue par le compte connecté ; le client ne peut pas imposer ses kcal.
Les aliments et les quantités restent ajustables dans le formulaire de repas.
Les nouveaux aliments choisis dans le catalogue utilisent leurs valeurs actuelles.

Le total consommé est `total du plat × portions consommées / portions préparées`.
Les valeurs manquantes restent « Non renseigné », les vrais zéros restent zéro,
et les totaux incomplets restent signalés. Modifier ou supprimer une recette
n’altère pas les repas précédemment enregistrés. Le bilan reflète les repas
enregistrés ; une journée vide ne signifie pas que l’adhérent n’a pas mangé.

## Activer sur la base locale dans pgAdmin

Les tests ont utilisé une base isolée `health_test` sur le port 55433. Aucun script
de cette étape n’a été appliqué à la base habituelle `fitness_franchise`.

1. Dans pgAdmin, sélectionner **fitness_franchise**, ouvrir le **Query Tool** avec
   le compte propriétaire des tables (par exemple `postgres`).
2. Si les étapes nutrition précédentes sont déjà appliquées, exécuter seulement
   **`database/migrations/add_personal_recipes.sql`**. Ce script est réexécutable
   et ne modifie ni les repas existants ni leurs valeurs.
3. Redémarrer le backend depuis le terminal habituel avec `DB_PASSWORD` déjà
   configuré. Depuis `backend/`, utiliser la commande de lancement habituelle,
   par exemple `./mvnw.cmd spring-boot:run`. Le backend doit charger le code actuel.
4. Ouvrir le frontend sur **http://localhost:5173**, puis **Ctrl + F5**.

Si les deux scripts de l’étape précédente n’ont pas encore été exécutés :
`add_meal_recipe.sql` → `seed_food_catalog_common.sql` → `add_personal_recipes.sql`.
Ils se trouvent tous dans `database/migrations/` et supposent les tables nutrition
historiques déjà installées. L’ordre complet pour une installation neuve est :
schéma initial → `add_meals.sql` → `extend_meal_nutrition.sql` →
`add_food_catalog.sql` → `seed_food_catalog.sql` → `add_consumed_meal_portions.sql` →
`add_meal_recipe.sql` → `seed_food_catalog_common.sql` → `add_personal_recipes.sql`.
Ne pas rejouer de fixtures sur une base existante.

Vérification SQL facultative :

```sql
SELECT to_regclass('public.personal_recipes');
SELECT count(*) FROM public.food_catalog;
```

## Tester dans le navigateur avec des données fictives

1. Avec un compte de test, ouvrir **Ma nutrition → Mon journal**, sélectionner
   une date réservée aux essais et noter le bilan initial.
2. Ouvrir **Mes recettes → Créer une recette**. Essayer d’enregistrer vide :
   le nom et au moins un aliment sont obligatoires, les erreurs restent proches
   des champs et le focus retourne au champ concerné.
3. Nommer la recette **Mon plat fictif 579**, garder **2 portions préparées**.
   Chercher **riz**, choisir la référence **crue** et saisir **140 g**. Ajouter
   **courgette crue**, **400 g**. Saisir des étapes fictives facultatives.
4. Vérifier **579 kcal pour le plat** et **289,5 kcal par portion**. Enregistrer.
   Faire **F5** : la recette est toujours dans Mes recettes. Revenir à Mon journal :
   le bilan initial est inchangé.
5. Sur la carte personnelle, cliquer **Ajouter à mon journal**. Vérifier le nom,
   les quantités, la date sélectionnée et 1 portion consommée. Changer à **1,5** :
   le total consommé affiche **434,25 kcal**. Enregistrer puis **F5** : le bilan
   augmente de 434,25 kcal et les quantités sont conservées.
6. Revenir à Mes recettes, **Modifier** la recette et changer le riz à **70 g** :
   la recette affiche **323,5 kcal pour le plat**, **161,75 kcal par portion**.
   Enregistrer et recharger. Le repas du journal reste à **434,25 kcal**.
7. Supprimer la recette : annuler la première confirmation, puis confirmer.
   La recette disparaît, le repas reste dans le journal, même après F5.
8. Depuis **Trouver une recette**, sélectionner avoine, lait et banane. Filtrer
   **Petit-déjeuner**, **Végétarien**, **30 minutes maximum** : deux propositions
   sont disponibles. Ajouter « Bol avoine, lait et banane » : le formulaire de
   repas reprend les ingrédients et la date du journal.
9. Avec un second compte, Mes recettes doit être vide. Une tentative de modifier,
   supprimer ou réutiliser l’identifiant d’une recette du premier compte renvoie
   404 sans exposer son contenu.
10. Vérifier la fenêtre à 375 puis 320 px et la navigation avec Tab, Entrée et
    Flèche bas dans la recherche d’aliment. Les actions et valeurs restent visibles.
    Sur une date sans repas, le bilan enregistré est zéro avec un message explicite.

## Contrôles effectués

- Build et lint frontend réussis ; **72 tests Node réussis**.
- Maven : **129 tests**, dont **122 réussis et 7 ignorés**, aucun échec.
- Tests PostgreSQL : confidentialité, CSRF, création, modification, suppression,
  réutilisation, instantanés conservés après mise à jour du catalogue, inconnues
  et vrais zéros, journal indépendant de la recette.
- Migration appliquée deux fois à la base isolée, sans erreur.
- Parcours Chromium avec React, Spring Boot et PostgreSQL réels : scénario
  579 / 2 et 1,5 portion, F5, deux brouillons indépendants sans identifiants HTML
  dupliqués, filtres et ajout d’une nouvelle recette locale, suppression confirmée,
  bilan inchangé après modification/suppression de la recette, mobile 320/375/640 px.
- Les comptes et repas fictifs du test navigateur sont supprimés après vérification.

## Fichiers de cette étape

- `database/migrations/add_personal_recipes.sql`.
- `backend/src/main/java/com/fitnessfranchise/backend/nutrition/PersonalRecipeController.java`,
  `PersonalRecipeService.java`, `MealService.java`.
- `backend/src/main/java/com/fitnessfranchise/backend/config/WebConfig.java`.
- `backend/src/test/java/com/fitnessfranchise/backend/nutrition/PersonalRecipeApiTest.java`,
  `PersonalRecipePostgresTest.java`.
- `frontend/src/components/PersonalRecipes.jsx`, `MealFoods.jsx`, `RecipeFinder.jsx`,
  `RecipePhoto.jsx`.
- `frontend/src/pages/NutritionPage.jsx`, `NutritionPage.css`.
- `frontend/src/utils/personalRecipes.js`, `personalRecipes.test.js`.
- `frontend/src/dev/recipes.js`, `recipes.test.js`.
- `docs/tests/nutrition-recettes-personnelles.md`.

Les autres modifications locales déjà présentes sont conservées. Aucun commit,
push ou déploiement n’a été effectué.
