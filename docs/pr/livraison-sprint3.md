# Livraison Sprint 3 — 9 décembre 2026

Branche : `integration/meriem-sprint3-20261205` ; PR #88 vers main, sans fusion.

## Installation
Le [guide commun](../../database/MIGRATION_SPRINT3.md) et [le SQL transactionnel](../../database/migrations/sprint3_complete.sql) remplacent les anciennes listes manuelles. Les 24 migrations individuelles restent disponibles. Les scripts de `database/tests/` sont des fixtures réservées aux bases isolées ; ne pas les lancer sur une base d’équipe.

## Fonctionnalités livrées
- Santé indépendante : mesures, IMC, dossier multi-entrées et historique, partage individuel privé par défaut, lecture seule coach, révocation au changement de coach.
- Nutrition : 30 recettes publiques et photos locales, catalogue PostgreSQL 56 aliments sourcés, recherche/filtres, favoris, recettes et photos privées, journal par date, totaux consommés, objectifs facultatifs et graphique sur sept jours.
- Badges : confirmation serveur des séances canoniques, protection contre les doublons, conservation des trophées historiques, progression dans le profil et célébration existante.
- Historique : 30 jours Europe/Paris, journées regroupées, filtres, cartes Santé/Nutrition/Badges.
- Navigation : menu du profil par rôle, header sombre escamotable sans bande beige ; pages Santé et profil accessibles directement après F5.

## Validation
- SQL complet : socle Sprint 1/2 avec ancien repas fictif, 24 tables et 56 aliments après migration ; données antérieures conservées ; réexécution identique ; rollback sur erreur volontaire vérifié sur une seconde base isolée.
- Frontend : 74 tests réussis, aucun échec ni test ignoré ; lint et build production réussis. Vite signale seulement un bundle principal dépassant 500 Ko, sans échec de compilation.
- Backend : 187 tests recensés, 176 réussis, 0 échec, 0 erreur, 11 ignorés. Les suites PostgreSQL Santé/Nutrition/Badges/Historique sont activées sur health_test:55433. Les 11 ignorés concernent les environnements spécifiques Auth (8), Activités (1) et Coaching (2), non configurés pour cette exécution.
- Les vérifications navigateur ciblées couvrent les rôles, routes, F5, responsive jusqu’à 320 px, filtres, formulaires, partage et célébration sur réponses de test isolées. Les 9 séances et 2 trophées de la démonstration restent inchangés, le dixième verrouillé.

## Confidentialité
Aucun dump, secret, mot de passe, compte de démonstration privé ou fichier temporaire n’est livré. Les secrets passent par les variables d’environnement locales. Aucun schéma de base habituelle n’a été modifié pendant cette publication. L’administration reste la contribution de l’équipe, sans ajout de fonctionnalité dans cette livraison.
