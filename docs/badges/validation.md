# Validation finale Badges — 8 décembre 2026

Branche`integration/meriem-sprint3-20261205`, environnement isolé5174/8082/55433, basehealth_test. Sauvegarde ZIP initiale vérifiée parSHA256 :494 fichiers suivis et non suivis.

## Tests techniques

| Suite | Réussis | Échecs | Ignorés |
| --- | ---: | ---: | ---: |
| Frontend complet | 101 | 0 | 0 |
| Backend complet avec PostgreSQL isolé | 183 | 0 | 0 |

Lint réussi ; buildVite réussi, module principal498,35ko avantgzip. Aucun ajout de dépendance. Les suites historiques opt-in ont été activées uniquement sur leurs bases isolées dédiées, au port55433.

Les11 tests backend propres aux badges comprennent les8 scénarios de`BadgePostgresTest`, le contratAPI/CSRF, l’absence de table et la désactivation du compteur. Ils vérifient les sources créées par les API réelles Activités/Coaching, les seuils0/1/4/5/9/10/11, l’idempotence, les dates conservées, les rôles/propriétaires, la connexion réelle, les corrections et les courses entre terminaison, synchronisation et annulation. Aucun ancien`completed_at` de fixture n’est utilisé comme preuve.

La migration`add_badge_sessions.sql` a été exécutée deux fois sans erreur surhealth_test. Aucune activité historique n’a été reclassifiée.

## Navigateur et intégration réelle

- 9 groupes Badges réels : profil, programme coach créé viaAPI, résultats renseignés dansReact, confirmation de séance dansReact, paliers et dialogues réels, F5/reconnexion, dates, annulation/suppression/correction, refus croisés, sept largeurs et erreurs réseau.
- 2 groupes Activités réelles : création depuis le formulaire existant, confirmation au clavier, Bronze automatique, focus, sept largeurs, suppression persistante et trophée historique conservé.
- 1 groupe de plusieurs attributions :10 terminaisons réelles, trois nouveaux trophées observés ensemble, un seul dialogue séquentiel sans perte, focus rétabli. Aucun mock.
- 4 groupes de démo : collection/filtres/tri, trois déblocages, sept largeurs, animations réduites, F5 et zéro appelAPI. Ces résultats ne sont pas présentés comme preuve du raccordement réel.
- Contrôle de production : code de simulation absent des bundles ; `/#demo-badges` ouvre l’application normale sans commandes de démo. Les appelsAPI de cette vérification sont interceptés pour ne pas contacter le backend habituel.

Preuve principale : deux activités et un programme explicitement reliés produisent une seule séance, puis le trophéeBronze est attribué dans la transaction serveur. Un seul exercice terminé et100% des exercices sans confirmation donnent zéro séance. Les demandes répétées n’augmentent pas le compteur. Une correction du programme invalide la séance ; les trophées et leurs dates restent conservés.

L’équipement du cluster isolé était absent : un seul équipement explicitement fictif, identifiant999001, a été ajouté àhealth_test pour tester le formulaire Activités. Ce n’est ni une migration ni une donnée de production.

## Non-régression

44 groupes Nutrition réussis : journal, catégories,30recettes/photos, favoris, recettes personnelles/photos privées, objectifs/historique, portions, calculs, dates, persistance et confidentialité.22 groupes Santé réussis : dossier/IMC, partage médical et nutritionnel, révocation, accès coach etA→B→A. Les contrôles de navigation couvrent Accueil, Profil, Activités, Catalogue et Coaching ; les tests Coaching historiques passent dans la suite complète.

Le passage au8décembre a nécessité d’adapter uniquement les scripts temporaires de tests datés : journée courante pour le partage Santé, sélection explicite du7décembre pour un scénario Nutrition historique. Aucun fichier de ces modules n’a été modifié.

## Preuves locales

Dossier`.tmp/badges-finalisation/` : logsbackend/frontend/lint/build, `browser-results.json`, `activites-results.json`, `multiples-results.json`, `demo-results.json`, `production-results.json`, `regression/`, `health-regression/`, captures et galerie comparative. Les erreurs503 injectées intentionnellement sont distinguées des erreurs API inattendues. Aucun`pageerror`JavaScript dans les parcours réussis.

Les tests navigateur sont comptés en groupes distincts des tests unitaires/JUnit ; il ne faut pas additionner leurs assertions aux101/183 tests.

## État de livraison

Le raccordement réel et la refonte sont fonctionnels et testés en isolé. Aucun blocage fonctionnel identifié dans le périmètre validé. Restent la relecture avec Lamia des trois changements partagés, la validation visuelle de Meriem et les migrations/activation de compteur sur la base d’équipe après autorisation. Le comportement préexistant du menu global ouvert à768px reste hors périmètre.

Aucun commit, push, merge, déploiement ni modification de la base habituelle. Les sources Santé/Nutrition et la navigation globale sont préservées.

Contrôle final :15fichiers existants modifiés dans le périmètre, dont les3points partagés autorisés ;479des494fichiers initiaux inchangés. Liste exhaustive dans`fichiers-modifies.txt`. Vérification après redémarrage : persistance et en-têtesno-store confirmés ; compte vierge àzéro réel conservé. Galerie :27captures et4comparaisons.

La galerie a été ouverte dans Chromium :35images chargées, aucune manquante. Les comptes fictifs sont confirmés hors Git. Le serveur preview4175, utilisé uniquement pour le contrôle de production, a été arrêté ; l’application isolée5174/8082/55433 reste active.
