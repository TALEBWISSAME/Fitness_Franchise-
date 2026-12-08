# Architecture Badges et séances canoniques

## Conservation de l’existant

React, CSS et SVG natifs ; Spring Boot, JdbcTemplate, records Java et transactions PostgreSQL. Aucun ajout de dépendance. `sport_badges` reste le registre des récompenses : clé unique(adherent_id,badge_code), attribution par `INSERT ... ON CONFLICT DO NOTHING`, dates jamais réécrites.

`CompletedSessionCounter` compte désormais les lignes de `badge_sessions` appartenant au compte, à l’étatCOMPLETED, avec instant de fin non futur et date effective passée/courante à Paris. Il ne consulte plus `activities.completed_at` ni le nombre de résultats d’exercice. L’activation exige le paramètre explicite et les trois tables de raccordement.

## Tables additives

- `badge_sessions` : idIDENTITY, adherent_idFK, status, performed_date, completed_at. ÉtatsCOMPLETED/CANCELLED/DELETED/NEEDS_CONFIRMATION. La contrainte assure un instant de fin nonNULL si et seulement si l’état estCOMPLETED.
- `badge_session_activities` : activity_idPK/FK, session_idFK. Une activité ne peut contribuer à deux séances.
- `badge_session_programs` : program_idPK/FK, session_idFK. Le contrat actuel associe un programme daté à une occurrence unique.

Les liens sont créés seulement après vérification serveur de leur propriété. Les sources restent inchangées. Les clés étrangères restreignent leur suppression physique tant qu’elles sont référencées. La suppression d’une séance depuis l’application est logique et conserve l’identité, empêchant un contournement par suppression/recréation.

## API

Toutes les routes sont personnelles, réservées àMEMBER, sans identifiant de propriétaire accepté :

| Méthode et route | Fonction |
| --- | --- |
| GET `/api/me/badges` | Récompenses et progression |
| POST `/api/me/badges/sync` | Rattrapage des récompenses réellement éligibles |
| GET `/api/me/badges/sessions` | Séances du compte et identifiants de leurs sources |
| POST `/api/me/badges/sessions/complete` | `{activityIds:[...],programId:...}` ; sources optionnelles séparément, au moins une requise |
| PUT `/api/me/badges/sessions/{id}/state` | `{status:"CANCELLED"}` ou`DELETED` ; aucune modification directe du compteur |

Une terminaison renvoie`before`, `after` et les séances. Ces deux vues serveur permettent à React de célébrer uniquement les nouveaux trophées confirmés. Les réponses personnelles sont`Cache-Control:no-store`.

## Transactions et concurrence

Toutes les commandes sensibles verrouillent d’abord la ligne de l’adhérent : terminaison, changement d’état, synchronisation et correction Coaching coordonnée. Les sources d’activité/programme sont ensuite vérifiées. Attribution et terminaison utilisent la même transaction : un échec annule l’ensemble.

Les lectures Badges prennent un verrou partagé sur cette même ligne, pour ne pas assembler une progression et des récompenses issues de commandes concurrentes différentes. Une correction bloque une terminaison concurrente, qui revalide les résultats après le verrou ; un résultat incomplet entraîne un refus. Une annulation validée précède la lecture de rattrapage qui attendait.

Les contraintes d’unicité constituent une protection supplémentaire, pas un remplacement de la validation des sources. Des sources déjà rattachées à deux séances différentes donnent409 ; aucune fusion implicite par date ou titre. Pour réactiver une séance annulée/corrigée/supprimée du suivi, toutes ses sources doivent être reconfirmées.
