> Livraison actuelle : utiliser [le guide commun Sprint 3](../../database/MIGRATION_SPRINT3.md) et son SQL complet. Les constats datés ci-dessous décrivent les étapes historiques de validation.

# Sprint 3 — bilan local de Meriem

Audit du 9 novembre 2026. Dépôt local Fitness_Franchise-, branche **main**.
Toutes les modifications présentes ont été conservées. Aucun commit, push,
fetch, migration sur la base habituelle ou échange avec l’équipe n’a été effectué.
Les essais écrivant en base ont exclusivement utilisé PostgreSQL isolé
`localhost:55433/health_test` et des comptes `@example.test`.

## Tableau des tâches 1 à 12

La numérotation ci-dessous reprend les fonctionnalités de la demande, sans
présumer des numéros des tickets distants non consultés.

| Tâche | Périmètre | État réel |
| --- | --- | --- |
| 1 | Taille et poids | CRUD des mesures, F5 et confidentialité vérifiés. |
| 2 | Plusieurs blessures | Ajout, modification et suppression indépendants, anciens textes, F5 vérifiés. |
| 3 | Plusieurs allergies | Suggestions et texte libre, précision/catégorie, CRUD et F5 vérifiés. |
| 4 | Limitations physiques | Mouvement et adaptation, CRUD indépendant, F5 vérifiés. |
| 5 | Partage coach | **Implémenté et testé sur base isolée** ; navigation coach et installation équipe à coordonner. Voir `docs/sante/validation.md`. |
| 6 | Journal des repas | Dates, CRUD, bilan consommé, F5 et confidentialité vérifiés. |
| 7 | Catalogue et calculs | Source USDA, cru/cuit, grammes, quatre valeurs, null/zéro/partiel, références historiques vérifiés. Catalogue habituel encore à 13 : script +30 à appliquer. |
| 8 | Recettes et photos | GET authentifié 200 avec état vide sur backend à jour isolé ; CRUD privé, ajout au journal, photos, F5 et mobile vérifiés. Migrations photo manquantes sur base habituelle. |
| 9 | Déclenchement automatique des badges | **Intégration réelle bloquée** : aucun signal de fin de séance. Adaptateur et règles préparés ; tests avec signal fictif isolé. Aucun comptage des séances prévues. |
| 10 | Stockage des badges | Implémenté et testé : clé unique adhérent/badge, date, concurrence, conservation. Migration à appliquer. |
| 11 | Mes badges dans le profil | Implémenté et testé : cartes, critères, état, progression et date. En configuration normale, progression indisponible, sans attribution fictive. |
| 12 | Validation et préparation PR | Contrôles locaux terminés, inventaire et description prêts. Activation locale après SQL/redémarrage ; revue, commit et push restent à Meriem. |

## Diagnostic du 404 des recettes

L’appel est **GET http://localhost:8080/api/me/recipes**, avec cookie de session.
`frontend/src/components/PersonalRecipes.jsx` demande `/me/recipes` au client API
dont la base est `/api`. `PersonalRecipeController.java` possède exactement
`@RequestMapping("/api/me/recipes")` et `@GetMapping`. **Pas de différence de route
à corriger.** Les ajouts utilisent POST, modifications PUT, suppressions DELETE.

À l’inspection, le port 8080 appartenait au processus Java **4460**, démarré
le 9 novembre à **12:20:49**, via Maven, classe principale
`com.fitnessfranchise.backend.BackendApplication`. Son classpath pointe vers le
backend de ce projet. `jcmd VM.class_hierarchy` confirme que cette instance a déjà
chargé `PersonalRecipeController` ; elle précède cependant la dernière version
compilée, notamment les photos et les badges. Ne pas présenter l’absence de table
comme la cause certaine d’un 404 : une route présente dont la requête SQL échoue
produit normalement un 500.

Le 404 historique n’a pas été reproduit contre le backend à jour : sur la base
isolée, un compte authentifié sans recette obtient **200 et `[]`**, puis voit
l’état vide normal. Aucun compte n’a été créé sur la base habituelle pour faire
ce contrôle. Son ancienne instance n’a pas été arrêtée par l’agent.

### État constaté sur fitness_franchise, port 5432

Inspection en lecture seule avec le compte applicatif, sans afficher de secret :

- `health_records`, `health_items`, `food_catalog` et `personal_recipes` existent.
- `meals.portions`, `foods`, `consumed_portions`, `recipe_id` existent.
- `personal_recipes.photo`, `photo_version` et `meals.photo` **manquent**.
- `sport_badges` manque ; `activities.completed_at` et un statut de fin manquent.
- Le catalogue contient **13** références, pas encore les 43 préparées.
- Les tables sont détenues par `postgres` ; `fitness_app` ne doit pas effectuer
  ces changements de schéma. Aucun script de cet audit n’a modifié cette base.

## Migrations SQL

### Pour l’équipe disposant de la base Sprint 2

Dans pgAdmin, sélectionner la bonne base et utiliser le propriétaire du schéma.
Si absent, appliquer le prérequis Sprint 2 déjà versionné
`add_adherent_profile_fields.sql`. Ne pas rejouer `tables.sql` ni des fixtures
sur une base existante. Les scripts Sprint 3 sont additifs et réexécutables.

Ordre proposé, tous dans `database/migrations/` :

1. `add_health_record.sql`
2. `add_meals.sql`
3. `extend_meal_nutrition.sql`
4. `add_food_catalog.sql`
5. `seed_food_catalog.sql`
6. `seed_food_catalog_common.sql`
7. `add_consumed_meal_portions.sql`
8. `add_meal_recipe.sql`
9. `add_personal_recipes.sql`
10. `add_recipe_photos.sql`
11. `add_sport_badges.sql`

Le catalogue est issu de USDA SR28, avec code NDB, description, lien de source et
empreinte d’archive dans les scripts. Les glucides suivent la convention USDA
par différence, fibres incluses. Aucun chiffre n’a été inventé.

### Pour l’installation habituelle inspectée de Meriem

Dans **pgAdmin → fitness_franchise → Query Tool**, compte **postgres**, exécuter :

1. `seed_food_catalog_common.sql` : 30 références additionnelles, sans écraser les anciennes.
2. `add_recipe_photos.sql` : colonnes photo et version, sans modifier les totaux.
3. `add_sport_badges.sql` : stockage, **sans activer** l’attribution réelle.

`add_personal_recipes.sql` a déjà été appliqué : pas besoin de le relancer.
Le rejouer ne remplace pas la migration des photos. Contrôles possibles :

```sql
SELECT count(*) FROM public.food_catalog; -- 43 après le remplissage
SELECT to_regclass('public.personal_recipes'), to_regclass('public.sport_badges');
SELECT table_name,column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name IN ('meals','personal_recipes')
AND column_name IN ('photo','photo_version','recipe_id');
```

**Ne pas appliquer** `database/tests/badges_completion_fixture.sql` ou les scripts
de démo à la base habituelle. Ils sont gardés par `current_database()='health_test'`.
Il n’existe aucun backfill qui déclare automatiquement les séances anciennes terminées.

## Redémarrage PowerShell

Utiliser le terminal habituel où `DB_PASSWORD` est déjà configuré. Ne pas copier
de mot de passe dans le chat, dans une commande versionnée ou dans ce document.
Ne pas arrêter un processus sans vérifier son identité.

```powershell
# Depuis la racine du dépôt : examiner l'instance, sans la tuer aveuglément.
$fitnessListener = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue |
    Select-Object -First 1
if ($fitnessListener) {
    $fitnessBackend = Get-CimInstance Win32_Process -Filter "ProcessId = $($fitnessListener.OwningProcess)"
    $fitnessBackend | Select-Object ProcessId, CommandLine
    if ($fitnessBackend.CommandLine -notmatch 'com\.fitnessfranchise\.backend\.BackendApplication') {
        throw 'Le port appartient à un autre processus. Identifier son projet avant de poursuivre.'
    }
    # Seulement après avoir vérifié qu'il s'agit de Fitness Franchise :
    Stop-Process -Id $fitnessBackend.ProcessId
}

if (-not $env:DB_PASSWORD) {
    throw 'Reprendre le terminal habituel configuré pour le backend, sans afficher le mot de passe.'
}
Set-Location backend
.\mvnw.cmd spring-boot:run
# Alternative si Maven est installé dans le PATH (exécuter une seule commande) :
# mvn spring-boot:run
```

Les commandes Maven s’exécutent depuis `backend`. Note locale : le wrapper a
échoué dans l’environnement PowerShell de Meriem ; dans ce cas, utiliser `mvn`
après avoir installé Maven dans le `PATH`. Après démarrage, un second terminal :

```powershell
(Invoke-WebRequest 'http://localhost:8080/api/health' -UseBasicParsing).StatusCode
# Attendu : 200
```

Le backend doit annoncer le port 8080 sans conflit. Ouvrir localhost:5173, faire
Ctrl + F5 et **se reconnecter** : le redémarrage peut invalider l’ancienne session.
Une lecture anonyme de `/api/me/recipes` doit être 401 ; après connexion elle doit
être 200, liste vide pour un compte neuf ou recettes de son compte uniquement.
Pour relancer Vite si nécessaire : `Set-Location frontend; npm.cmd run dev`
depuis la racine, dans un terminal distinct.

## Dépendances précises à coordonner

### Coach — Wissame et Lamia

L’intégration actuelle fournit les rôles MEMBER/COACH et la table `coach_members`. Le module Santé vérifie ce rattachement à chaque lecture coach et lie chaque consentement à un couple précis. Les partages médicaux et nutritionnels, la révocation, le changement A → B → A et les refus croisés sont implémentés et testés sur la base isolée.

Voir [le rapport Santé actuel](../sante/validation.md) et [la coordination du trigger](../sante/coordination-rattachement.md). Restent à coordonner avec Lamia : le montage de `CoachHealthView` dans ses pages et une autorisation séparée avant installation sur la base d’équipe. Les autres sections de ce rapport décrivent leur validation historique.

### Fin de séance — équipe en charge de Mes séances

Le POST `/api/activities` enregistre une date, un équipement, une durée et une
distance. Il n’expose aucun événement de fin et accepte une date future. Le
compteur hebdomadaire existant compte toutes les lignes et n’est pas une preuve
de séance terminée. Les réservations du frontend restent des démonstrations locales.

Le socle des badges attend un contrat explicite : `activities.completed_at`
**TIMESTAMPTZ**, écrit par un événement serveur de fin lié à l’adhérent connecté.
Une activité prévue garde cette valeur NULL. Si l’équipe adopte un autre modèle,
adapter `CompletedSessionCounter` à ce contrat plutôt que d’inférer la fin d’après
la date. Un compte sans propriétaire n’est jamais compté.

Le drapeau `fitness.badges.completed-sessions-enabled` est **false par défaut**.
Ne l’activer qu’après intégration/validation du contrat de fin réel. Même activé,
l’adaptateur retourne indisponible si la colonne attendue n’existe pas avec le bon
type. Il exclut les événements/dates futurs. Le frontend distingue indisponibilité
et zéro séance réellement terminée.

Le chargement de Mes badges déclenche POST `/api/me/badges/sync`, avec session et
CSRF. Le serveur décide des badges, et la clé primaire `(adherent_id,badge_code)`
avec `ON CONFLICT DO NOTHING` empêche les doublons. Les dates d’obtention restent
stables ; les badges acquis ne sont pas révoqués si l’historique est retiré.

## Contrôles et limites

- Frontend : **74 tests Node réussis**, lint sans avertissement et build Vite réussi.
- Backend : **137 tests recensés : 130 réussis, 7 ignorés**, aucun échec.
  La suite complète a été exécutée puis le nouveau test du compteur a été exécuté
  séparément. Les 7 ignorés sont `ActivityPostgresIntegrationTest` (1, opt-in
  RUN_POSTGRES_TESTS/DB_PASSWORD) et `AccountPostgresIntegrationTest` (6, base dédiée
  fitness_franchise_w01_test non configurée). Ils n’ont pas été redirigés vers la
  base habituelle. Les intégrations PostgreSQL santé/nutrition/badges de ce sprint
  ont bien été exécutées sur health_test.
- Badges : seuils 0→1, 4→5, 9→10 ; progression ; premier chargement des séances
  déjà terminées fictives ; 8 synchronisations concurrentes, 3 lignes uniques ;
  F5 et dates stables ; autre compte isolé ; séances prévues et événements futurs
  exclus ; badges conservés après retrait de l’historique ; défaut sans signal.
- Chromium, services réels isolés : GET recettes 200/[] et état vide, santé avec
  deux entrées par catégorie puis modification/suppression séparées, ancien texte
  libre modifiable, mesures et F5, refus intercomptes ; recette 579 kcal, portion
  289,5 puis 1,5 portion 434,25 après F5 ; recette modifiée/supprimée sans effet sur
  le repas ; bibliothèque, photos, version de remplacement, confidentialité des
  images, reprise sans doublon ; mobile 320/375/640 px. Les écrans badges ont été
  vérifiés avec et sans le signal fictif, sur deux processus de test distincts.
- À faire sur l’installation habituelle après SQL : redémarrage, reconnexion et
  vérification de Mes recettes dans son navigateur. Le 404 historique n’a pas été
  reproduit avec le code à jour isolé ; la base habituelle n’a pas été migrée.
- À coordonner : vraies fins de séance ; pour Santé, montage du composant coach et installation équipe des migrations déjà testées en isolé.

Commandes frontend depuis `frontend/` :

```powershell
npm.cmd run build
npm.cmd run lint
$fitnessTests = @(rg --files src -g '*.test.js')
node --test $fitnessTests
```

Pour reproduire les tests PostgreSQL, démarrer exclusivement le cluster de test
isolé (celui de cet environnement : dossier temporaire fitness-health-pg-20261108,
port 55433), appliquer les migrations à **health_test**, puis son fixture de fin :

```powershell
& 'C:/Program Files/PostgreSQL/18/bin/psql.exe' -h localhost -p 55433 -U postgres -d health_test -v ON_ERROR_STOP=1 -f database/tests/badges_completion_fixture.sql
$env:NUTRITION_TEST_DB_URL = 'jdbc:postgresql://localhost:55433/health_test'
$env:HEALTH_TEST_DB_URL = $env:NUTRITION_TEST_DB_URL
Set-Location backend
.\mvnw.cmd test
# Alternative si Maven est installé dans le PATH :
# mvn test
```

Le fixture `completed_at` est **un signal de test**, pas une migration métier.
Les comptes fictifs de cet audit ont été nettoyés et les serveurs/cluster de test
arrêtés à la fin. L’instance habituelle sur 8080 a été conservée.

## Démo de trois minutes

Préparer un backend **isolé** sur 8081 avec les migrations et le fixture de fin,
`--fitness.badges.completed-sessions-enabled=true`. Pour une démo avec un Vite
standard qui appelle 8080, arrêter d’abord l’ancienne instance identifiée puis
lancer le backend isolé sur **8080** en surchargeant son URL JDBC vers health_test,
son utilisateur postgres et son mot de passe vide de test. Ne jamais activer le
signal fictif sur fitness_franchise. Créer `demo-sprint3@example.test` dans cette
application isolée, choisir une date de journal vide, préparer la recette fictive
avec riz 140 g/courgette 400 g/2 portions. Les modifications de date ne changent
pas les grammes du plat.

- **0:00–0:50** — Mon profil, Espace santé. Enregistrer 172 cm/66 kg, ajouter une
  blessure fictive et une allergie Latex fictive, montrer la modification séparée.
  Pour la version actuelle Santé, utiliser le scénario réel de `docs/sante/demarrage-windows.md` ; sans coach/protection active, le partage reste indisponible.
- **0:50–2:10** — Ma nutrition, Mes recettes. Montrer la recette à 579 kcal pour
  le plat ; ajouter au journal une portion, 289,5 kcal. Modifier à 1,5 portion,
  enregistrer, F5 : 434,25 kcal. La recette seule n’augmentait pas le bilan.
- **2:10–3:00** — Mon profil, Mes badges : zéro fin confirmée. Dans pgAdmin,
  connecté à **health_test**, exécuter `database/tests/demo_sprint3_badge.sql`
  une fois. Revenir via Espace santé puis Mes badges : Premier entraînement est
  obtenu et daté. Recharger/revenir : une seule attribution. Préciser que le signal
  de fin est une fixture isolée et que l’événement réel reste à coordonner.

Sans backend de démonstration isolé préparé, montrer l’état indisponible et les
résultats des tests plutôt que simuler un déblocage sur la base habituelle.

## Fichiers et préparation Git

Inventaire exhaustif par santé/nutrition/badges/migrations/fichiers partagés :
**`docs/pr/sprint3-files.txt`**. Description prête à copier :
**`docs/pr/sprint3-meriem.md`**.

Les changements déjà présents dans **AuthForm.jsx** et **FitnessPremiumLogin.css**
concernent la page de connexion : ils sont préservés et exclus de cet inventaire.
Les hunks partagés de ProfilePage.css, ProfilePage.jsx, App.jsx et des menus
nécessitent une revue avant ajout ; ne pas écraser les contributions des collègues.

La branche est toujours **main**. Branche proposée, à créer lors de la revue :
**feat/meriem-sprint3-sante-nutrition-badges**. Depuis la racine :

```powershell
git status --short
git diff --stat
git switch -c feat/meriem-sprint3-sante-nutrition-badges
# Pour les nouveaux fichiers : ajouter uniquement ceux de docs/pr/sprint3-files.txt.
git add backend/src/main/java/com/fitnessfranchise/backend/badges backend/src/test/java/com/fitnessfranchise/backend/badges
git add backend/src/main/java/com/fitnessfranchise/backend/nutrition backend/src/test/java/com/fitnessfranchise/backend/nutrition
git add backend/src/main/java/com/fitnessfranchise/backend/health/MedicalRecordController.java backend/src/main/java/com/fitnessfranchise/backend/health/MedicalRecordService.java
git add backend/src/test/java/com/fitnessfranchise/backend/health/MedicalRecordApiTest.java backend/src/test/java/com/fitnessfranchise/backend/health/MedicalRecordPostgresTest.java
git add frontend/src/components/HealthRecord.jsx frontend/src/components/HealthRecord.css frontend/src/components/HealthItemForm.jsx frontend/src/components/HealthProfilePreview.dev.jsx
git add frontend/src/components/MealFoods.jsx frontend/src/components/PersonalRecipes.jsx frontend/src/components/RecipeFinder.jsx frontend/src/components/RecipePhoto.jsx frontend/src/components/RecipePhotoPicker.jsx frontend/src/components/SportBadges.jsx frontend/src/components/SportBadges.css
git add frontend/src/pages/NutritionPage.jsx frontend/src/pages/NutritionPage.css frontend/src/utils/healthDescription* frontend/src/utils/mealNutrition* frontend/src/utils/nutrition* frontend/src/utils/personalRecipes* frontend/src/dev/recipes* frontend/public/images/recipes
# Ajouter les 11 migrations listées plus haut, sans ajouter de sauvegarde de base.
git add database/migrations/add_health_record.sql database/migrations/add_meals.sql database/migrations/extend_meal_nutrition.sql database/migrations/add_food_catalog.sql database/migrations/seed_food_catalog.sql database/migrations/seed_food_catalog_common.sql database/migrations/add_consumed_meal_portions.sql database/migrations/add_meal_recipe.sql database/migrations/add_personal_recipes.sql database/migrations/add_recipe_photos.sql database/migrations/add_sport_badges.sql
git add database/tests/health_bootstrap.sql database/tests/badges_completion_fixture.sql database/tests/demo_sprint3_badge.sql
git add docs/tests/sante-sprint3.md docs/tests/nutrition*.md docs/tests/sprint3-meriem-validation.md docs/pr
# Fichiers partagés : sélectionner les hunks nécessaires, pas les changements étrangers.
git add -p .gitignore backend/src/main/java/com/fitnessfranchise/backend/config/WebConfig.java backend/src/main/resources/application.properties frontend/src/App.jsx frontend/src/api.js frontend/src/api.test.js frontend/src/components/MemberExperienceShell.jsx frontend/src/components/TopNavigation.jsx frontend/src/components/ProfilePreview.dev.jsx frontend/src/pages/ProfilePage.jsx frontend/src/pages/ProfilePage.css
git diff --cached --check
git diff --cached --name-only
git diff --cached
# Seulement après votre revue :
git commit -m "feat(sprint3): sante, nutrition et socle des badges sportifs"
git push -u origin feat/meriem-sprint3-sante-nutrition-badges
```

Ne pas utiliser `git add .`. Le .gitignore exclut désormais les `.env`, logs et
sauvegardes courantes. Cela ne retire pas les anciens fichiers déjà suivis :
`backend/demarrage.log` était déjà versionné, il n’a pas été modifié par cet audit.
Les sources versionnées utilisent `${DB_PASSWORD}` et les identifiants des tests
sont fictifs ; vérifier encore l’index avant commit. Aucun secret n’a été ajouté
aux nouveaux fichiers de cette étape.

Titre de PR proposé : **feat(sprint3): dossier santé, nutrition et socle des badges sportifs**.
Le texte doit distinguer la coordination du montage coach (partage testé en isolé) et la dépendance de fin de séance,
afin que Wissame et Lamia puissent évaluer ce qui est prêt et ce qui reste à intégrer.
