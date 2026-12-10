# Intégration finale Sprint 3 — 8 décembre 2026

Dossier : Fitness_Franchise-integration-sprint3. Branche : integration/meriem-sprint3-20261205. Aucun commit, push, merge ou migration de la base habituelle.

## Réalisations

- CoachHealthView monté dans le dossier de l’adhérent sélectionné de TrainingWorkspace, en lecture seule et avec chargement différé. Aucune nouvelle navigation. La clé du composant réinitialise la fiche à chaque changement d’adhérent ; requêtes précédentes annulées et résultats périmés non affichés.
- Le panneau est à l’intérieur de la colonne dossier existante : la grille, les performances et le calendrier de Lamia gardent leur placement. Les styles propres au panneau sont limités à HealthPremium.css.
- MealService, PersonalRecipeService et NutritionService vérifient explicitement le rôle MEMBER avant l’accès aux données personnelles. Le partage coach continue d’utiliser les calculs du membre autorisé, après validation du rattachement et des consentements. Les aliments publics du catalogue ne sont pas des données personnelles.
- Correction minimale du focus Badges : l’élément de retour est un état React plutôt qu’une référence lue pendant le rendu ; dépendance de l’effet du dialogue explicitée. Le contrat des séances, les trois paliers et les dates historiques restent inchangés.
- Raccordements Badges existants vérifiés sans réécriture du coaching. Administration non développée : le rôle ADMIN reste authentifiable et ses refus d’accès personnels sont testés ; aucun module de Wissame n’est remplacé.

## Sauvegarde des fichiers et historique

`.tmp/integration-finale-20261208/avant-integration.zip` : 510 fichiers suivis/non suivis et configuration locale de validation ; lecture complète et comparaison SHA256 de chaque entrée réussies. `historique-avant.bundle` : historique Git sauvegardé et `git bundle verify` réussi. Le manifeste est conservé dans baseline.json.

## Sauvegarde PostgreSQL et restauration

Connexion à fitness_franchise:5432 avec fitness_app, uniquement en lecture. Les mots de passe ne sont pas dans les sources, rapports ou commandes documentées. Le dump privé est stocké sous `.tmp/integration-finale-20261208/private/`, protégé par ACL Windows et ignoré par Git.

Un snapshot PostgreSQL exporté a été maintenu en transaction REPEATABLE READ READ ONLY pendant le dump et le relevé des empreintes. L’archive a été listée, restaurée dans une nouvelle base sur55433 et les empreintes des11tables vérifiées avant migration. Les10scripts manquants ont été appliqués seulement à cette copie. Les empreintes des colonnes et lignes originales ont été à nouveau vérifiées après migration et après les tests applicatifs ; les lignes fictives ajoutées pour les essais sont exclues de ce contrôle des lignes originales.

- Copie : `fitness_franchise_repetition_20261208_150527`, port55433.
- Archive : 35929 octets ; SHA256 `6ac1b1045c1690906ccd44f0d26f2b7e1f070c11b52f19d46dcb242e78c159d4`.
- Avant :11tables et43aliments. Après migration :23tables et56aliments.
- Compte applicatif de validation : `fitness_validation_20261208150533`, LOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE, sans ownership des tables ; héritage du rôle fitness_app. Les parcours HTTP du build normal ont utilisé ce compte. Aucun identifiant de la base habituelle n’a été changé.

## Migrations réellement manquantes

1. `database/migrations/sprint3_training.sql`
2. `database/migrations/seed_food_catalog_recipes.sql`
3. `database/migrations/seed_food_catalog_ciqual.sql`
4. `database/migrations/seed_food_catalog_drinks_snacks.sql`
5. `database/migrations/extend_personal_recipe_metadata.sql`
6. `database/migrations/add_nutrition_favorites.sql`
7. `database/migrations/add_nutrition_goals.sql`
8. `database/migrations/add_health_sharing.sql`
9. `database/migrations/enable_health_assignment_revocation.sql`
10. `database/migrations/add_badge_sessions.sql`

Les14autres scripts ont leurs effets déjà présents dans la base habituelle. Les scripts de database/tests sont exclus. Le paquet exact prêt pour pgAdmin est `.tmp/integration-finale-20261208/migrations-pgadmin-a-valider.sql` ; ses empreintes sont dans migration-plan.json. Il vérifie la cible fitness_franchise:5432 et le rôle propriétaire avant toute migration.

**Aucune de ces10migrations n’a été appliquée sur la base habituelle.** Le compte fitness_app possède la base mais pas les tables existantes, qui appartiennent à postgres ; il ne suffit donc pas pour ALTER TABLE personal_recipes et les opérations sur les références protégées. L’exécution finale nécessite l’autorisation de Meriem et une session propriétaire, par exemple postgres dans pgAdmin. Aucune modification de mot de passe, de rôle ou de droits n’est réalisée sur la base habituelle.

## Résultats exacts

| Vérification | Réussis | Échecs | Ignorés |
| --- | ---: | ---: | ---: |
| Frontend complet | 101 | 0 | 0 |
| Backend complet, bases isolées | 186 | 0 | 0 |
| Nutrition, build normal et copie migrée | 44 groupes | 0 | 0 |
| Badges/Activités, build normal et copie migrée | 12 groupes | 0 | 0 |
| Santé, health_test | 22 groupes | 0 | 0 |
| Consultation coach intégrée, build normal et copie migrée | 5 groupes | 0 | 0 |

Lint et build réussis, sans avertissement de règle ; aucune nouvelle dépendance. Les3nouveaux tests NutritionRolePostgresTest couvrent COACH/ADMIN refusés même avec des autorités falsifiées, le partage sélectif préservé et l’isolation des repas. Les83groupes navigateur ne sont pas additionnés aux tests unitaires/JUnit.

Les parcours couvrent Nutrition complète (30recettes/photos, journal CRUD, catégories, portions, favoris, recettes personnelles/photos privées, objectifs/historique), Santé/IMC/dossier et consentements, Badges et séances, Coaching et navigation. Révocation et changement de coach C→D→C testés réellement ; aucun transfert/rétablissement. Changement d’adhérent avec requête retardée : ancienne fiche effacée immédiatement. Seules les données explicitement partagées sont visibles ; aucun repas, ingrédient, photo privée ou favori n’est transmis.

F5/reconnexion, session expirée, CSRF, autres adhérents/coachs et rôle ADMIN sont vérifiés. Responsive320/375/390/768/1024/1440/1920. Les contrôles existants de menu sont utilisés sans modifier la navigation globale. Les erreurs503 injectées pour tester le réessai sont distinguées des erreurs inattendues.

## Services et validation manuelle

- Environnement principal conservé : http://127.0.0.1:5174/ → backend8082 → health_test:55433. Le backend a été redémarré à jour ; une reconnexion peut être nécessaire. Le compte merr(id25) reste rattaché au coach fictif513 et ses données saisies sont conservées. Pour le coach : se connecter puis ouvrir directement `http://127.0.0.1:5174/#entrainement`, choisir merr ; la consultation est dans son dossier.
- Build normal de répétition : http://localhost:5173/ → backend8080 → copie restaurée/migrée55433. Ce backend8080 de validation ne se connecte PAS à fitness_franchise:5432. Ne pas confondre les comptes des deux environnements.
- Identifiants fictifs de la copie : `.tmp/integration-finale-20261208/COMPTES-COPIE.txt`, hors Git. Aucun mot de passe réel n’y figure.

1. Sur la copie, connecter le coach fictif et choisir A puis B : les fiches changent immédiatement, B privé reste vide.
2. Connecter A dans un autre profil de navigateur, ouvrir Santé/partage et activer une mesure/entrée/calories seulement. Actualiser le dossier coach : seuls ces éléments apparaissent.
3. Révoquer, actualiser, puis refaireF5/reconnexion : aucun accès conservé à la lecture suivante. A→B→A a été testé automatiquement ; ne pas modifier les rattachements de comptes réels pour le rejouer.
4. A peut utiliser Nutrition ; le coach/ADMIN ne peuvent pas accéder aux routes personnelles Nutrition. Le coach conserve uniquement les agrégats autorisés de A.
5. Enregistrer une activité puis confirmer sa séance : attribution Badges par le serveur ; demande répétée sans double comptage. Corriger/annuler : progression ajustée, trophées historiques conservés.
6. Le rôle ADMIN se connecte mais aucune console d’administration n’est annoncée. Son absence ne bloque pas les trois modules de Meriem.

## Commandes de démarrage

Depuis la racine d’intégration, vérifier d’abord les ports pour éviter les doublons. Les services sont laissés actifs.

```powershell
Get-NetTCPConnection -State Listen -LocalPort 55433,8082,5174
Set-Location frontend
npm.cmd run dev -- --config ../.tmp/vite.integration.config.mjs
```

Backend principal, dans un autre terminal depuis backend :

```powershell
$env:SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:55433/health_test'
$env:SPRING_DATASOURCE_USERNAME='postgres'
$env:SPRING_DATASOURCE_PASSWORD=''
$env:DB_PASSWORD='isolated-fictitious-placeholder'
$env:SERVER_PORT='8082'
$env:SPRING_JPA_SHOW_SQL='false'
./mvnw.cmd spring-boot:run '-Dspring-boot.run.arguments=--fitness.badges.completed-sessions-enabled=true'
# Alternative : mvn spring-boot:run avec les mêmes arguments, si Maven est dans PATH.
```

Le wrapper a eu un problème local de téléchargement ; Maven déjà présent dans son cache a été utilisé. Les commandes de démarrage de la copie chargent ses identifiants depuis le fichier privé app-runtime.json, sans les coder dans les sources (voir demarrage-copie.ps1 local). Ne pas activer le compteur sur la base habituelle avant la migration finale autorisée.

## État final et publication

Les trois modules sont intégrés et testés ; aucun blocage fonctionnel identifié dans le périmètre. Restent l’accord final de migration, l’exécution par le propriétaire des tables, la validation manuelle et l’autorisation GitHub. Prévoir ensuite des commits par module, avec relecture des changements partagés et inclusion explicite des fichiers non suivis indispensables. Aucun git add global, reset, commit, push, merge ou rebase effectué.
