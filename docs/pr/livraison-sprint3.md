# Livraison Sprint 3 — Nutrition, Santé et Badges

Branche à publier après autorisation : `integration/meriem-sprint3-20261205`.
La structure et le design actuels sont conservés. Aucun commit ni push effectué.

## État validé

Migration de la base habituelle exécutée par Meriem dans pgAdmin. Contrôle après migration : 23 tables publiques et 56 aliments. Backend démarré avec le rôle applicatif `fitness_app`. Contrôles rapides réussis : dossier médical et consentements, Nutrition (30 recettes, objectifs, favoris, journal), trois trophées avec suivi réel activé, contexte et programmes Coaching. Ces contrôles ne constituent pas une nouvelle campagne complète de tests.

## Installation pour l’équipe

Configurer PostgreSQL localement et transmettre son mot de passe au backend par `DB_PASSWORD`, sans fichier versionné contenant de secret. Depuis `backend`, lancer `.\mvnw.cmd spring-boot:run`, ou `mvn spring-boot:run` lorsque Maven est dans le PATH. Depuis `frontend`, lancer `npm.cmd ci` puis `npm.cmd run dev`. Backend 8080, frontend `http://localhost:5173/`. Activer `FITNESS_BADGES_COMPLETED_SESSIONS_ENABLED=true` uniquement après installation et validation du schéma des séances. Chaque membre utilise ses propres comptes ; aucun identifiant de connexion n’est livré.

## Migrations

Ne pas rejouer le schéma initial sur une base existante. Les dépendances complètes sont décrites dans `docs/badges/migrations-sprint3.md`. Les dix scripts effectivement nécessaires et appliqués sur la base de Meriem étaient, dans l’ordre :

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

Ces scripts ne sont pas un remplacement des migrations antérieures : contrôler les prérequis sur chaque autre base. Les scripts de vérification et de démonstration restent dans `database/tests/`, séparés des migrations.

## Commits proposés

1. `feat(nutrition): finaliser journal, recettes, catalogue, favoris et objectifs`
2. `feat(sante): partager les données autorisées dans l’espace coach`
3. `feat(badges): attribuer les trophées aux séances confirmées`
4. `style(profil): harmoniser les modules avec l’accueil`
5. `docs(sprint3): préparer migrations et livraison`

Les blocs de `TrainingWorkspace.jsx` sont à répartir entre Santé et Badges ; `TrainingService.java` et `ActivitiesPage.jsx` concernent le raccordement des séances. Ne pas indexer globalement ces fichiers partagés sans relire leurs blocs. Les ressources et composants de présentation communs aux trois modules peuvent être réunis dans le quatrième commit pour éviter leur duplication.

## Publication

La liste explicite des changements candidats est `docs/pr/livraison-sprint3-fichiers.txt`. Elle complète les fichiers déjà présents dans les commits de la branche, notamment les migrations antérieures et les contributions de Lamia et Wissame. Les guides locaux, identifiants, archives, dumps, logs, bases et captures temporaires ne sont pas à publier. Préparer l’index par chemins et blocs, contrôler le diff indexé, puis demander l’autorisation avant commit/push. Publier cette branche et ouvrir une PR vers `main`, sans fusion ni push forcé.
