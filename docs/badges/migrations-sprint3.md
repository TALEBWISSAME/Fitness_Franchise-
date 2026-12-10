> Livraison actuelle : utiliser [le guide commun Sprint 3](../../database/MIGRATION_SPRINT3.md) et son SQL complet. Les constats datés ci-dessous décrivent les étapes historiques de validation.

# Préparation des migrations Sprint 3 — aucune exécution sur la base habituelle

Document préparé le 8 décembre 2026. **Ne pas exécuter automatiquement cette liste.** Vérifier les migrations réellement manquantes sur `fitness_franchise` avec l’équipe et obtenir l’autorisation. Aucun dump réel ni migration habituelle n’a été exécuté pendant cette mission.

## Ordre et scripts réellement présents

Les identifiants indiquent un ordre compatible avec les dépendances. Les blocs indépendants peuvent être installés séparément. Chemins exacts relatifs à la racine d’intégration :

| Ordre | Chemin exact | Objectif | Prérequis | Validation existante | Risques/contrôles spécifiques |
| --- | --- | --- | --- | --- | --- |
| S0 | `database/migrations/tables.sql` | Socle Sprint2 comptes/activités/équipements | Audit du schéma existant | Présent ; suites historiques réussies | Ne pas rejouer sans diagnostic des anciennes données |
| S1 | `database/migrations/allow_display_name_registration.sql` | Compatibilité du nom d’inscription | S0 | Socle validé en isolé | Anciennes colonnes à conserver ; coordination équipe |
| S2 | `database/migrations/add_adherent_profile_fields.sql` | Champs facultatifs du profil | S0 | Socle validé en isolé | Aucune valeur personnelle à remplacer |
| C1 | `database/migrations/sprint3_training.sql` | Rattachement et programmes de Lamia | S0/S1 | Tests Coaching réussis | Accord Lamia avant installation équipe |
| N1 | `database/migrations/add_meals.sql` | Journal des repas personnels | S0 | Présente ; parcours validés | FK et rôle fitness_app |
| N2 | `database/migrations/extend_meal_nutrition.sql` | Portions préparées et instantanés JSONB | N1 | Présente ; anciens repas validés | Droits UPDATE/DELETE et JSONB |
| N3 | `database/migrations/add_food_catalog.sql` | Catalogue pour100g | N2 | Présente ; calculs validés | NULL distinct de zéro ; identifiants stables |
| N4 | `database/migrations/seed_food_catalog.sql` | Références USDA SR28 initiales | N3 | Catalogue isolé validé | Pas de changement des instantanés historiques |
| N5 | `database/migrations/seed_food_catalog_common.sql` | Aliments courants USDA | N4 | Catalogue isolé validé | Contrôler les conflits d’identifiants |
| N6 | `database/migrations/seed_food_catalog_recipes.sql` | Aliments des recettes publiques | N4/N5 | 30recettes validées | Préserver recipe_key et cru/cuit |
| N7 | `database/migrations/seed_food_catalog_ciqual.sql` | Fromage blanc précis Ciqual2020/19646 | N6 | Source et calculs documentés | Ne remplace pas l’ancienne référence non spécifiée |
| N8 | `database/migrations/seed_food_catalog_drinks_snacks.sql` | Aliments des boissons/snacks | N4/N5/N6/N7 | Six nouvelles recettes validées | Ingrédients infusés distincts des consommés |
| N9 | `database/migrations/add_consumed_meal_portions.sql` | Portions consommées distinctes des préparées | N2 | 579÷2=289,5kcal validé | Remplit les anciennes valeurs NULL avec portions ; comparer anciens totaux |
| N10 | `database/migrations/add_meal_recipe.sql` | Provenance recette du repas | N9 | Vignettes/persistance validées | Instantanés nutritionnels inchangés |
| N11 | `database/migrations/add_personal_recipes.sql` | Recettes privées et JSONB | N3/N9/N10 | Confidentialité validée | Droits de séquence/propriété |
| N12 | `database/migrations/add_recipe_photos.sql` | Photos privées et versions | N11/N10 | Photos privées/F5 validés | BYTEA augmente la taille de sauvegarde |
| N13 | `database/migrations/extend_personal_recipe_metadata.sql` | Description/catégorie/durée facultatives | N11 | Formulaires validés | Anciennes recettes conservées |
| N14 | `database/migrations/add_nutrition_favorites.sql` | Favoris persistants | N11 | Isolation/persistance validées | Contraintes de recettes personnelles |
| N15 | `database/migrations/add_nutrition_goals.sql` | Objectifs personnels facultatifs | S0 | Objectifs/historique validés | Aucun objectif médical imposé |
| H1 | `database/migrations/add_health_record.sql` | Mesures et entrées médicales | S0 | CRUD/IMC validés | Données sensibles et droits restreints |
| H2 | `database/migrations/add_health_sharing.sql` | Trois tables de consentements individuels | H1/C1 et Nutrition | Exécutée deux fois en isolé ; partage validé | Privé par défaut ; aucune permission de démo à importer |
| H3 | `database/migrations/enable_health_assignment_revocation.sql` | Révocation au changement de coach | H2/C1 | Accord isolé reçu ; A→B→A et concurrence validés | Trigger partagé : accord équipe/Lamia distinct requis |
| B1 | `database/migrations/add_sport_badges.sql` | Récompenses et dates uniques | S0 | Seuils et persistance validés | Ne jamais réinitialiser les dates |
| B2 | `database/migrations/add_badge_sessions.sql` | Séances canoniques et liens uniques | B1/C1/S0 et backend coordonné | Exécutée deux fois ; parcours réels et concurrence validés | Contrat et trois changements partagés approuvés en isolé ; activation équipe à valider |

L’état«présente» décrit le cluster isolé et les validations locales antérieures/rejouées ; il ne signifie pas que le script a été installé sur la base habituelle. Seules les migrations réellement absentes doivent y être envisagées. L’ensemble n’a pas été rejoué en bloc sur une copie de la base habituelle.

Les scripts de`database/tests/`, notamment`health_bootstrap.sql`, `badges_completion_fixture.sql` et`demo_sprint3_badge.sql`, sont **exclus** de l’ordre d’installation équipe. Le compteur actuel n’utilise plus le champ de fixture`activities.completed_at`.

## Contrôles communs avant/après

Avant : confirmer base/port/propriétaire, rôlefitness_app, schéma/colonnes/contraintes, compatibilité avec Lamia et sauvegarde restaurable. Relever les comptes de lignes et quelques totaux historiques sans exporter de données personnelles dans les rapports.

Après chaque script : lire Messages/erreurs dans pgAdmin, contrôler tables/colonnes/FK/index et droits effectifs. Vérifier les comptes et données historiques, les références du catalogue et les anciens totaux nutritionnels.

Santé : toutes les permissions nouvelles doivent être vides ; vérifier le trigger actif etA→B→A avec des comptes fictifs sur une base d’essai, pas sur les comptes réels. Badges : aucune séance ancienne n’est reclassifiée ; le compteur reste désactivé tant que code coordonné, tables et parcours ne sont pas validés. Vérifier les dates des trophées inchangées.

Exemple de diagnostic en lecture seule :

```sql
BEGIN TRANSACTION READ ONLY;
SELECT current_database(), current_user, current_setting('port');
SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;
SELECT table_name,column_name,data_type,is_nullable FROM information_schema.columns
 WHERE table_schema='public' AND table_name IN
 ('activities','meals','personal_recipes','food_catalog','health_records','health_items',
  'coach_members','training_programs','training_results','sport_badges','badge_sessions')
 ORDER BY table_name,ordinal_position;
SELECT tgname,tgenabled FROM pg_trigger WHERE tgname='health_assignment_revocation';
COMMIT;
```

## Sauvegarde préparatoire — uniquement après accord

Le dump contient des données personnelles et des photos : stockage local privé, jamais dans Git, le chat ou une galerie. Ne pas mettre de mot de passe dans la commande ; utiliser l’invite PostgreSQL ou un fichierpgpass protégé.

Dans PowerShell, après arrêt des écritures applicatives pour une sauvegarde cohérente au niveau métier :

```powershell
$pgBin = 'C:/Program Files/PostgreSQL/18/bin'
$backupDirectory = Join-Path $env:USERPROFILE 'FitnessFranchise-backups-prives'
New-Item -ItemType Directory -Force -Path $backupDirectory
$backupFile = Join-Path $backupDirectory ('fitness_franchise-avant-sprint3-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.dump')
& "$pgBin/pg_dump.exe" -h localhost -p 5432 -U postgres -d fitness_franchise -Fc -f $backupFile
if ($LASTEXITCODE -ne 0) { throw 'Sauvegarde échouée : ne pas migrer.' }
& "$pgBin/pg_restore.exe" --list $backupFile
Get-FileHash -LiteralPath $backupFile -Algorithm SHA256
```

Une liste d’archive n’est pas à elle seule une preuve de restauration. Après autorisation, restaurer dans **une nouvelle base vide**, sans toucher à l’originale :

```powershell
& "$pgBin/createdb.exe" -h localhost -p 55433 -U postgres -T template0 fitness_franchise_restore_check
if ($LASTEXITCODE -ne 0) { throw 'La base de vérification doit être nouvelle et vide.' }
& "$pgBin/pg_restore.exe" -h localhost -p 55433 -U postgres -d fitness_franchise_restore_check --exit-on-error $backupFile
if ($LASTEXITCODE -ne 0) { throw 'Restauration échouée : ne pas migrer.' }
```

Adapter les rôles/propriétaires après analyse : ne pas supprimer aveuglément les ACL ni changer l’ownership pour contourner une erreur. Contrôler contraintes, droits et comptes de lignes. La copie de restauration contient des données réelles : accès local restreint, aucune capture de contenu, aucun test fonctionnel avec ces données ; les tests applicatifs continuent avec les comptes fictifs dehealth_test.

Si une migration échoue, arrêter et analyser ; les scripts sont transactionnels individuellement, mais une série déjà validée ne se défait pas par un uniqueROLLBACK. Utiliser la sauvegarde vérifiée pour préparer une restauration de remplacement séparée, puis coordonner le basculement après validation. AucunDROP, aucun`--clean` ni remplacement automatique de la base habituelle dans cette procédure.

Dans pgAdmin après autorisation : sélectionnerfitness_franchise, ouvrir QueryTool sous son propriétaire, exécuter seulement les scripts diagnostiqués manquants dans l’ordre et s’arrêter à la première erreur. Redémarrer ensuite le backend de l’équipe avec le code intégré. L’activation des badges est une décision de livraison séparée après validation du raccordement.

## Diagnostic et répétition effectivement réalisés — 8 décembre 2026

La mission d’intégration finale a maintenant sauvegardé fitness_franchise:5432 en lecture seule, restauré une copie sur55433 et appliqué les10scripts réellement manquants uniquement sur cette copie. Les données originales sont conservées après migration et tests, et le build normal fonctionne avec un compte applicatif non superutilisateur. La base habituelle reste non migrée. Voir [le rapport et la liste exacte](../pr/integration-finale-20261208.md). Les mentions antérieures de simple préparation décrivent l’étape précédente.
