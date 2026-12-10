# Nutrition — Sprint 3 de Meriem

**Complément cohérence visuelle :** voir [audit des effets existants et parcours intermodules](coherence-visuelle.md). Ajustements locaux Nutrition, 99 tests frontend et 7 groupes navigateur visuels réussis, sans modifier les pages de l’équipe.

Le module réutilise React, Spring Boot, JdbcTemplate, les records Java et PostgreSQL. Il ne modifie ni le bandeau, ni les autres écrans, ni le design system. Les objectifs sont des repères saisis par l’adhérent, jamais des recommandations automatiques.

## Complément catégories

Les quatre catégories de repas sont persistantes et modifiables ; chaque groupe affiche ses sous-totaux consommés. Les six filtres de bibliothèque combinent catégorie, recherche et favoris. **Aucune migration supplémentaire.** Voir [catégories et contrôles](categories.md) : 99 tests frontend, 27 tests backend Nutrition et 6 groupes navigateur complémentaires réussis. Les résultats de refonte plus bas restent les preuves de la phase précédente.

## Parcours disponibles

- **Mon journal** : date du jour à Paris par défaut, calendrier, précédent/suivant, retour à aujourd’hui, bilan des quatre nutriments, sous-totaux consommés par catégorie, repas regroupés par type, composition, modification et suppression confirmée.
- **Mes recettes** : bibliothèque publique de 30 recettes, recherche par nom, cinq catégories, filtres rapide/végétarien/favoris et assistant ingrédients. La bibliothèque fonctionne aussi sans sélectionner d’ingrédient.
- **Fiche recette** : ingrédients pesés, étapes, portions, durée, valeurs par portion et ajout au formulaire du journal. Un repas n’est créé qu’après confirmation.
- **Recettes personnelles** : vue interne distincte, nom, portions, ingrédients, instructions, description/catégorie/durée facultatives et photo facultative. Les anciennes recettes restent valides.
- **Favoris** : recettes publiques et personnelles, persistantes et propres au compte.
- **Mon évolution** : sept jours se terminant à la date sélectionnée, quatre indicateurs, graphique SVG et tableau accessible.
- **Mes objectifs** : quatre repères facultatifs, modification, champs vides pour les désactiver individuellement et désactivation globale confirmée.

Aucune donnée fictive n’est injectée dans l’application. Les recettes publiques sont un catalogue éditorial local ; les repas, recettes privées, favoris et objectifs proviennent du serveur. Les comptes fictifs utilisés pour les tests restent dans l’environnement PostgreSQL isolé.

## Architecture

| Élément | Rôle |
| --- | --- |
| `frontend/src/pages/NutritionPage.jsx` / `.css` | Journal, date, navigation interne et formulaire du repas |
| `components/MealFoods.jsx` | Recherche du catalogue, grammes, références et valeurs calculées |
| `components/NutritionInsights.jsx` / `.css` | Objectifs et historique accessible |
| `components/RecipeFinder.jsx`, `RecipeDetails.jsx`, `RecipeLibrary.css` | Bibliothèque, filtres et fiche détaillée |
| `components/PersonalRecipes.jsx` / `.css` | Recettes privées et métadonnées |
| `components/RecipePhoto.jsx`, `RecipePhotoPicker.jsx` | Images locales, vignette neutre et photo personnelle |
| `hooks/useNutritionFavorites.js` | Favoris serveur et synchronisation des vues |
| `utils/mealNutrition.js`, `publicRecipes.js`, `personalRecipes.js`, `nutritionInsights.js`, `nutrition.js` | Calculs, validation et dates |
| `dev/recipes.js` | Catalogue public utilisé en production, malgré le nom historique du dossier |
| `backend/.../nutrition/MealService.java` | Catalogue autoritaire, instantanés et calcul des portions |
| `PersonalRecipeService.java`, `NutritionService.java` | Recettes personnelles, favoris, objectifs et historique |

Les ingrédients restent stockés en JSONB dans `meals.foods` et `personal_recipes.foods`. Aucune deuxième architecture JPA n’a été créée.

## API

Toutes les routes privées réutilisent la session existante. Les écritures réutilisent le jeton CSRF du projet.

| Méthode et route | Fonction |
| --- | --- |
| `GET /api/foods` | Catalogue alimentaire |
| `GET /api/me/meals?date=YYYY-MM-DD` | Repas de la date, calculs serveur inclus |
| `POST /api/me/meals` | Ajouter un repas |
| `PUT`, `DELETE /api/me/meals/{id}` | Modifier/supprimer son repas |
| `GET /api/me/meals/{id}/photo` | Copie privée de la photographie du repas |
| `GET`, `POST /api/me/recipes` | Lister/créer ses recettes |
| `PUT`, `DELETE /api/me/recipes/{id}` | Modifier/supprimer sa recette |
| `GET`, `POST /api/me/recipes/{id}/photo` | Lire/téléverser une photo privée |
| `GET`, `PUT /api/me/nutrition/goals` | Lire/enregistrer ses repères |
| `POST /api/me/nutrition/goals/reset` | Désactiver les repères |
| `GET`, `POST /api/me/nutrition/favorites` | Lister/ajouter ses favoris |
| `POST /api/me/nutrition/favorites/remove` | Retirer un favori |
| `GET /api/me/nutrition/history?end=YYYY-MM-DD` | Sept jours, moyennes et dénominateurs |

Les variantes DELETE des objectifs et favoris existent également. Le frontend utilise les variantes POST pour respecter le CORS de développement existant sans modifier `WebConfig.java`.

## Calculs et historique

Pour chaque nutriment :

```text
ingrédient = référence pour 100 g × grammes / 100
plat = somme des ingrédients renseignés
consommé = plat × portions consommées / portions préparées
bilan du jour = somme des valeurs consommées des repas de la date
```

Le serveur utilise `BigDecimal`, avec `DECIMAL128` pour les divisions. Exemple : 579 kcal pour deux portions préparées, une consommée, donnent **289,5 kcal** au bilan. Les grammes concernent toujours le plat entier ; modifier les portions ne les change pas.

Le serveur retrouve les nouvelles références par identifiant et ignore les valeurs nutritionnelles non fiables envoyées par le client. Les références et sources utilisées sont sauvegardées dans les ingrédients du repas. Une modification du catalogue ou de la recette ne recalcule pas l’historique avec les nouvelles références. Une photo personnelle est copiée dans le repas et survit à la suppression de sa recette.

`null` signifie valeur inconnue, jamais zéro. Un vrai zéro reste affiché. Un total est partiel si certains aliments ou repas n’ont pas de référence connue pour ce nutriment. Un ancien repas contenant seulement son nom reste modifiable.

L’historique distingue `mealCount=0` d’un repas à valeur inconnue et d’un apport réellement nul. La moyenne de chaque nutriment porte uniquement sur les jours où sa valeur est connue. `averageSampleDays` fournit le dénominateur ; les valeurs partielles sont signalées. Aucun zéro n’est inventé pour compléter une journée sans repas.

## Confidentialité et photos

Le propriétaire vient de la session, jamais d’un identifiant libre fourni par React. Les lectures, mises à jour et suppressions sont filtrées par adhérent côté serveur. Les favoris personnels vérifient le propriétaire de la recette ; leur clé primaire empêche les doublons et la clé étrangère les supprime lorsque la recette disparaît.

Les images personnelles sont décodées côté serveur : JPEG ou PNG réel, 5 Mo et 24 mégapixels maximum. Elles sont redimensionnées et réencodées en JPEG, stockées en BYTEA, servies avec `private, no-store` et `nosniff`. Une URL appartenant à un autre compte est refusée.

## Photographies et sources

L’[inventaire définitif](inventaire-recettes.md) et sa [version JSON](inventaire-recettes.json) donnent les 30 noms de fichiers attendus, les ingrédients et les briefs. Déposer les photos validées dans `frontend/public/images/recipes/`, en WebP, cible 800 × 600, moins de 150 Ko lorsque possible. Les associations actuelles suivent automatiquement `RECIPES[].photoFile` ; la provenance des 30 fichiers est documentée dans `photos-30.md`. Les six anciennes images sont conservées et sauvegardées.

Les 30 photographies fournies par Meriem sont intégrées en vrais WebP 800 × 600 sous 150 Ko. Les sources originales sont conservées et les anciennes images sauvegardées. Voir [le contrôle et les neuf réserves visuelles](photos-30.md). La photo des energy balls a été corrigée par Meriem ; aucune génération supplémentaire n’a été effectuée pendant l’intégration.

Les [références alimentaires](sources-aliments.md) et leur [complément boissons/snacks](inventaire-boissons-snacks.md) documentent la vérification des 54 références USDA SR28 et 216 valeurs. Le fromage blanc explicite à 3 % utilise maintenant la référence Anses Ciqual 19646 (catalogue 2000001), vérifiée dans l’archive officielle ; voir [sources-ciqual.md](sources-ciqual.md). L’ancienne référence générique 1000001 reste inconnue pour préserver sa signification et les historiques. Les glucides SR28 sont les glucides par différence, fibres comprises.

## Migrations locales dans pgAdmin

Ces instructions ne déclenchent aucune migration automatiquement. Elles concernent une base dont le socle Nutrition existant est déjà installé : `add_meals`, `extend_meal_nutrition`, `add_food_catalog`, les deux anciens scripts de remplissage, `add_consumed_meal_portions`, `add_meal_recipe`, `add_personal_recipes` et `add_recipe_photos`.

Après sauvegarde de la base et validation de Meriem, ouvrir **la bonne base** dans pgAdmin, Query Tool, puis ouvrir et exécuter chaque fichier complet, dans cet ordre :

1. `database/migrations/extend_personal_recipe_metadata.sql`
2. `database/migrations/add_nutrition_favorites.sql`
3. `database/migrations/add_nutrition_goals.sql`
4. `database/migrations/seed_food_catalog_recipes.sql`
5. `database/migrations/seed_food_catalog_drinks_snacks.sql`
6. `database/migrations/seed_food_catalog_ciqual.sql`

Exécuter avec le propriétaire du schéma, pas le compte applicatif limité. Les scripts sont réexécutables et n’écrasent ni les anciens repas, ni leurs références. Les scripts ont été testés sur le PostgreSQL isolé du port 55433 ; ils n’ont pas été appliqués à `fitness_franchise`.

Après application autorisée, redémarrer le backend à jour puis le frontend. Depuis `backend`, utiliser `.\mvnw.cmd spring-boot:run` si le wrapper fonctionne ou `mvn spring-boot:run` si Maven est installé dans le PATH. Depuis `frontend`, utiliser `npm run dev`. Les identifiants PostgreSQL restent dans l’environnement local, jamais dans la documentation.

## Vérification

Voir [validation et parcours navigateur](validation.md). Les captures et journaux de la refonte finale sont dans `.tmp/nutrition-premium/`, ignoré par Git. Les preuves des étapes précédentes sont conservées. Aucun commit ni push n’a été effectué.


## Extension boissons et snacks

Voir [les six recettes supplémentaires](inventaire-boissons-snacks.md) pour les quantités définitives, références, valeurs par portion et le script `seed_food_catalog_drinks_snacks.sql`, à appliquer seulement après validation sur la base habituelle. Les sources photographiques utilisateur restent intactes ; le contrôle des fichiers est décrit dans [photos-30.md](photos-30.md).


## Clôture et livraison

La [validation finale](validation.md) et le [rapport de refonte](refonte-premium.md) donnent les résultats actuels : **97 tests frontend, 169 tests backend, 38 groupes navigateur et 180 contrôles photo individuels**. Lint et build passent. Les sources couvrent 54 références USDA (216 valeurs) et une référence Anses Ciqual (4 valeurs). Les quatre types de journal restent inchangés ; « Boissons » est un filtre de bibliothèque et correspond à « Collation » dans le journal.

La refonte utilise `components/NutritionPremium.css`, `NutritionVisuals.jsx` et `utils/nutritionPresentation.js` pour l’identité locale, les cercles et la répartition 4/4/9, sans modifier les styles globaux. Les maquettes ont été retrouvées dans `maquettes/`. Les bannières réutilisent des images existantes. La navigation partagée présente un chevauchement préexistant à 768 px quand le menu est ouvert : il est documenté et n’a pas été modifié.

[Guide Windows et scénario manuel](demarrage-windows.md). Galerie comparative : `.tmp/nutrition-premium/galerie-comparative.html`. Comptes fictifs : `.tmp/nutrition-premium/COMPTES-VALIDATION.txt` (hors Git). Les services isolés restent accessibles sur 5174 / 8082 / 55433.

## Complément d’intégration finale — 8 décembre 2026

Les services personnels Nutrition sont réservés au rôle MEMBER : repas, recettes/photos privées, objectifs, favoris et historique. COACH/ADMIN sont refusés ; la consultation coach reste disponible uniquement via les agrégats explicitement autorisés du membre, dans Coaching. Aucun calcul ni donnée historique modifié. Voir [le rapport final](../pr/integration-finale-20261208.md).
