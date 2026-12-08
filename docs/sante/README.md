# Santé — Sprint 3 de Meriem

Module personnel et partage sélectif réalisés dans `Fitness_Franchise-integration-sprint3`, branche `integration/meriem-sprint3-20261205`.

Fonctionnalités : mesures et IMC indicatif, blessures/allergies/limitations multiples, formulaires enrichis, anciennes descriptions libres, états privés/partagés, permissions individuelles médicales et nutritionnelles, révocation, protection au changement de coach et composant coach en lecture seule.

Les données restent privées par défaut. Aucune donnée des maquettes n’est injectée dans l’application. Les exemples de démonstration et comptes fictifs sont limités à la base isolée.

- [Architecture, API et portée temporelle](architecture-partage.md)
- [Sécurité et limites](securite.md)
- [Coordination du rattachement partagé](coordination-rattachement.md)
- [Refonte et différences avec les cinq maquettes](refonte-premium.md)
- [Résultats de validation](validation.md)
- [Démarrage Windows et parcours manuel](demarrage-windows.md)
- [Fichiers modifiés](fichiers-modifies.txt)

## Migrations

Prérequis existants : comptes et profils Sprint 2, `add_health_record.sql`, rattachement de Lamia dans `sprint3_training.sql`. Le socle Nutrition doit être installé pour ses agrégats et objectifs.

Nouveaux scripts, dans cet ordre :

1. `database/migrations/add_health_sharing.sql` — trois tables de consentement vides, propres à Santé.
2. `database/migrations/enable_health_assignment_revocation.sql` — trigger sur le rattachement partagé, **validation spécifique requise avant installation**.

Les deux scripts ont été exécutés deux fois uniquement sur `localhost:55433/health_test`. L’autorisation spécifique reçue couvre cette base isolée, pas la base habituelle. Les tests vérifient également le refus de partage lorsque le trigger est désactivé.

Dans pgAdmin, après coordination/autorisation pour une autre base : sauvegarder celle-ci, sélectionner la base exacte et son propriétaire, exécuter les scripts réellement manquants dans l’ordre ci-dessus, puis redémarrer le backend à jour. Ne pas appliquer de fixture de test sur une base habituelle.

## Accès local

Application : <http://127.0.0.1:5174/> → Mon espace → Espace santé.

Consultation coach autonome : <http://127.0.0.1:5174/health-coach-preview.html>, après connexion avec le compte coach fictif. Le composant est maintenant également monté directement dans le dossier sélectionné de Coaching, après autorisation de Meriem ; cette page de développement reste facultative. Voir [la validation finale](../pr/integration-finale-20261208.md).

Galerie comparative : `.tmp/sante-finalisation/galerie-comparative.html`. Comptes fictifs locaux : `.tmp/sante-finalisation/COMPTES-VALIDATION.txt` (hors Git).

Aucun commit, push, merge, déploiement ou changement de la base habituelle. Le code Nutrition, ses images et ses calculs sont préservés.
