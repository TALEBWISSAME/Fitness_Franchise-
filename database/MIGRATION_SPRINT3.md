# Migration et démarrage Sprint 3

## Prérequis
PostgreSQL 14 ou supérieur ; base existante Sprint 2 `fitness_franchise` (tables `adherents`, `activities`, `equipments`, `weekly_goals`, `activity_stats`) et rôle applicatif existant `fitness_app`. Exécuter avec le propriétaire des tables, ou `postgres`. Le script ne crée ni rôle, ni mot de passe, ni compte utilisateur. Les recettes publiques et leurs photos sont livrées dans le frontend ; le SQL installe les 56 références alimentaires, pas des repas fictifs.

## Installation Windows PowerShell / pgAdmin
1. Depuis votre copie du dépôt, sans modifications locales non sauvegardées :
```powershell
git fetch origin
git switch integration/meriem-sprint3-20261205
git pull --ff-only origin integration/meriem-sprint3-20261205
```
Si la branche n’existe pas localement : `git switch --track origin/integration/meriem-sprint3-20261205`. Ne pas écraser un travail local ; le sauvegarder avant de changer de branche.
2. Sauvegarder la base : pgAdmin → clic droit `fitness_franchise` → Backup → format Custom → fichier privé hors du dépôt. Vérifier la restauration dans une base de test avant toute migration importante. Arrêter les écritures applicatives pendant la migration.
3. Sélectionner la base `fitness_franchise` dans pgAdmin, connexion propriétaire ou `postgres`, puis Tools → Query Tool.
4. Ouvrir `database/migrations/sprint3_complete.sql` et exécuter **tout le fichier**, sans sélectionner un extrait. Aucune commande psql ni chemin local n’est nécessaire.
5. Attendre `COMMIT`. Tout est transactionnel : une erreur annule la migration. Si pgAdmin interrompt l’exécution avant la fin, lancer `ROLLBACK;`, corriger la cause et rejouer le fichier entier. Ne pas continuer avec des extraits. Les données existantes et les dates de trophées sont conservées ; les consentements existants ne sont pas réinitialisés.
6. Vérifier :
```sql
SELECT current_database();
SELECT count(*) AS aliments FROM public.food_catalog; -- 56 références livrées, davantage si enrichi localement
SELECT to_regclass('public.health_history'), to_regclass('public.badge_sessions'), to_regclass('public.coach_members');
SELECT tgname,tgenabled FROM pg_trigger WHERE tgname IN ('health_assignment_revocation','health_records_history','health_items_history');
```
Le socle testé comporte 24 tables publiques ; des modules supplémentaires peuvent en ajouter. Le suivi Santé ne reconstitue pas de faux événements passés. Les repas sont classés par leur date et les badges par leur date d’obtention sur les 30 derniers jours.
7. Java 21, Node.js 22.12+ (ou 20.19+), npm et Maven wrapper sont nécessaires. Aucune dépendance supplémentaire n’a été ajoutée pour cette livraison.
8. Dans un terminal PowerShell, depuis la racine du dépôt :
```powershell
$env:SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5432/fitness_franchise'
$env:SPRING_DATASOURCE_USERNAME='fitness_app'
$secretSprint3=Read-Host 'Mot de passe PostgreSQL local de fitness_app' -AsSecureString
$env:DB_PASSWORD=[System.Net.NetworkCredential]::new('', $secretSprint3).Password
$env:FITNESS_BADGES_COMPLETED_SESSIONS_ENABLED='true'
Set-Location backend
.\mvnw.cmd spring-boot:run
# Alternative si Maven est installé dans PATH : mvn spring-boot:run
```
Le wrapper a rencontré un problème de téléchargement sur le PC de développement ; Maven dans le PATH est l’alternative. Ne copier aucun chemin Maven propre à ce PC. Adapter uniquement les variables d’environnement à votre port, base et utilisateur ; ne versionner aucun secret.
9. Autre terminal, depuis la racine :
```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --host localhost --port 5173
```
Ouvrir http://localhost:5173/ ; backend 8080. Ne pas démarrer une deuxième instance sur des ports déjà occupés. `Ctrl+C` arrête chaque service ; relancer la même commande le redémarre.

## Vérification fonctionnelle
Utiliser vos comptes locaux : aucun identifiant privé n’est publié. Le coach doit être réellement rattaché à l’adhérent dans Coaching. Santé est privée par défaut ; le coach ne consulte que les éléments autorisés. Nutrition est personnelle aux adhérents. Les badges comptent les séances explicitement confirmées, jamais chaque exercice ; une séance compte une seule fois. Le changement de coach révoque les consentements et ne les restaure pas automatiquement.
Routes : `/#profil`, `/#sante`, `/#nutrition`, `/#bien-etre`, `/#entrainement`. La progression sportive se trouve dans `/#profil-badges` ; l’ancien `/#badges` ouvre cette même section.

## Ordre des sources incluses
Le fichier complet conserve les migrations individuelles et remplace seulement leurs transactions séparées par une transaction unique.

1. `allow_display_name_registration.sql`
2. `add_adherent_profile_fields.sql`
3. `sprint3_training.sql`
4. `add_meals.sql`
5. `extend_meal_nutrition.sql`
6. `add_food_catalog.sql`
7. `seed_food_catalog.sql`
8. `seed_food_catalog_common.sql`
9. `seed_food_catalog_recipes.sql`
10. `seed_food_catalog_ciqual.sql`
11. `seed_food_catalog_drinks_snacks.sql`
12. `add_consumed_meal_portions.sql`
13. `add_meal_recipe.sql`
14. `add_personal_recipes.sql`
15. `add_recipe_photos.sql`
16. `extend_personal_recipe_metadata.sql`
17. `add_nutrition_favorites.sql`
18. `add_nutrition_goals.sql`
19. `add_health_record.sql`
20. `add_health_sharing.sql`
21. `enable_health_assignment_revocation.sql`
22. `add_sport_badges.sql`
23. `add_badge_sessions.sql`
24. `add_health_history.sql`

## Réexécution et sécurité
Les ajouts utilisent les gardes existantes ; les références utilisent `ON CONFLICT DO NOTHING`. Les rôles, mots de passe et comptes ne sont jamais modifiés. Les droits nécessaires sont accordés à `fitness_app` sur les objets applicatifs comme dans les migrations individuelles. Les triggers de consentement et d’historique sont installés atomiquement. Une structure locale incompatible provoque une erreur et un rollback plutôt qu’une destruction ou une correction hasardeuse de données.

## Validation de livraison — 9 décembre 2026
Test sur une nouvelle base isolée représentant Sprint 1/2, avec un ancien repas fictif : migration réussie, 24 tables, 56 aliments, conservation des anciennes valeurs. Réexécution : empreintes de toutes les tables identiques. Erreur volontaire avant COMMIT dans une seconde base : aucune nouvelle table persistée. Aucun essai sur la base habituelle.
