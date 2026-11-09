# Ajouter une photo à une recette personnelle

## Activer dans pgAdmin

1. Sélectionner **fitness_franchise** puis ouvrir le Query Tool avec le compte
   propriétaire des tables, généralement **postgres**.
2. Si les recettes personnelles ne sont pas encore installées, exécuter d’abord
   `database/migrations/add_personal_recipes.sql`.
3. Exécuter **`database/migrations/add_recipe_photos.sql`**. Le script est
   réexécutable ; il ajoute les colonnes photo et assure également la présence
   de `meals.recipe_id`, qui manquait lors du précédent diagnostic.
4. Redémarrer le backend depuis le terminal habituel où `DB_PASSWORD` est défini.
5. Recharger le frontend avec **Ctrl + F5**.

Les autres migrations nutrition restent des prérequis : schéma initial,
`add_meals.sql`, `extend_meal_nutrition.sql`, `add_food_catalog.sql`,
`seed_food_catalog.sql`, `add_consumed_meal_portions.sql`. Les scripts et données
du catalogue ne sont pas modifiés par cette étape.

La migration a uniquement été appliquée à la base de test isolée `health_test`
sur le port 55433, deux fois pour vérifier sa réexécution. Elle n’a pas été
appliquée à la base habituelle `fitness_franchise`.

## Parcours navigateur

1. Se connecter avec un compte de test puis ouvrir **Ma nutrition → Mes recettes
   → Créer une recette**.
2. Cliquer **Ajouter une photo**. Choisir une image fictive **JPG ou PNG**, de
   **5 Mo maximum**. Un aperçu s’affiche ; **Annuler le choix** permet de revenir
   au choix précédent sans modifier la recette enregistrée.
3. Saisir un nom fictif, deux portions et les ingrédients du plat entier. Par
   exemple : riz cru 140 g et courgette crue 400 g. Vérifier **579 kcal pour le
   plat**, **289,5 kcal par portion**.
4. Cliquer **Enregistrer la recette**. La photo apparaît sur la carte compacte.
   Faire **F5** : elle est conservée.
5. Cliquer **Modifier → Changer la photo**, choisir une autre image fictive,
   enregistrer et recharger. La nouvelle photo est visible.
6. **Ajouter à mon journal**, choisir la date et une portion consommée,
   enregistrer puis faire **F5**. La vignette apparaît dans le journal ; le bilan
   augmente de **289,5 kcal** dans cet exemple.
7. Modifier ou supprimer la recette d’origine : le repas garde sa photo et ses
   valeurs nutritionnelles. Les repas enregistrés avant l’ajout d’une photo ne
   sont pas modifiés rétroactivement.
8. Essayer un SVG ou une image supérieure à 5 Mo : une erreur s’affiche près du
   choix de photo. Aucun repas ni total n’est modifié.
9. Avec un second compte, vérifier qu’il ne peut pas lire les photos du premier
   compte, y compris via leurs URL : le serveur répond 404. Sans connexion : 401.
10. Réduire la fenêtre à 375 puis 320 px : aperçu, boutons et cartes restent visibles.

Si le transfert de la photo échoue après création de la recette, un message
explique que la recette est déjà enregistrée. **Enregistrer la recette** peut
être relancé sans créer de doublon. On peut aussi annuler le choix de photo et
enregistrer la recette sans photo, puis la modifier plus tard.

## Stockage et protection

- Aucune clé API ni service externe : la photo vient de l’ordinateur ou du téléphone.
- La photo est facultative. Aucun changement des calculs nutritionnels.
- Le serveur vérifie le contenu réel JPEG/PNG, la limite de 5 Mo et de 24
  mégapixels avant décodage, puis produit un JPEG de 1024 px maximum sur son
  plus grand côté. Les métadonnées originales ne sont pas copiées.
- Les images sont stockées en `BYTEA` dans PostgreSQL. Les listes JSON ne chargent
  pas les octets des photos ; elles renvoient seulement leur présence/version.
- Envoi multipart protégé par session et CSRF : `POST /api/me/recipes/{id}/photo`.
- Lecture privée : `GET /api/me/recipes/{id}/photo` et
  `GET /api/me/meals/{id}/photo`, avec `Cache-Control: private, no-store` et
  `X-Content-Type-Options: nosniff`.
- Chaque accès vérifie l’adhérent connecté. Un repas reçoit sa propre copie de
  la photo à sa création depuis une recette, indépendamment des modifications
  futures de cette recette.
- En cas de photo absente/inaccessible, les cartes gardent le visuel neutre.

## Vérifications effectuées

- Build et lint frontend réussis, sans avertissement ; **74 tests Node réussis**.
- Maven : **133 tests**, **126 réussis**, **7 ignorés**, aucun échec.
- Tests serveur : conversion PNG vers JPEG, réduction des dimensions, rejet des
  faux fichiers/vides/trop volumineux, session/CSRF, confidentialité, copie dans
  le repas et conservation après suppression de la recette.
- Parcours Chromium avec React, Spring Boot à jour et PostgreSQL isolé : aperçu,
  rejet SVG, échec d’envoi simulé puis reprise sans doublon, photo de recette et
  vignette après F5, remplacement, journal inchangé après remplacement/suppression,
  refus pour le deuxième compte et affichage 320/375 px.
- Images et données utilisées pour les tests entièrement fictives. Comptes et
  repas de test supprimés à la fin. Aucune donnée utilisateur modifiée.

## Fichiers modifiés ou ajoutés

- `database/migrations/add_recipe_photos.sql`.
- `backend/src/main/resources/application.properties`.
- `backend/src/main/java/com/fitnessfranchise/backend/nutrition/RecipeImage.java`,
  `PersonalRecipeController.java`, `PersonalRecipeService.java`,
  `MealController.java`, `MealService.java`.
- `backend/src/test/java/com/fitnessfranchise/backend/nutrition/RecipeImageTest.java`,
  `PersonalRecipeApiTest.java`, `PersonalRecipePostgresTest.java`.
- `frontend/src/api.js`, `api.test.js`.
- `frontend/src/components/RecipePhotoPicker.jsx`, `RecipePhoto.jsx`, `PersonalRecipes.jsx`.
- `frontend/src/utils/personalRecipes.js`, `personalRecipes.test.js`.
- `frontend/src/pages/NutritionPage.jsx`, `NutritionPage.css`.
- `docs/tests/nutrition-photos-personnelles.md`.

Travail conservé en local, sans commit, push ou déploiement.
