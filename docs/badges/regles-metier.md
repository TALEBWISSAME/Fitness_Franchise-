# Règles métier — contrat validé

| Métal | Code conservé | Nom | Condition |
| --- | --- | --- | --- |
| Bronze | FIRST_WORKOUT | Premier entraînement | 1séance confirmée |
| Argent | ON_TRACK | En bonne voie | 5séances confirmées |
| Or | TEN_WORKOUTS | Cap des10 | 10 séances confirmées |

Aucun palier15/20/30 n’est ajouté. Les nombres illustratifs des maquettes ne sont pas repris.

Une séance possède une identité canonique, un propriétaire, une date effective et un état. Elle est terminée seulement après confirmation de l’adhérent et validation serveur : sources possédées, non futures, une même date effective ; pour un programme, au moins un exercice et tous les résultats terminés. Les résultats d’exercice ne sont pas comptés individuellement.

Le modèle Coaching actuel conserve un seul résultat par exercice : **un programme daté représente une occurrence unique**, conformément à l’accord reçu. Une deuxième réalisation nécessite un nouveau programme. La répétition d’un modèle avec plusieurs occurrences historiques n’est pas présente dans le projet et n’a pas été ajoutée à cette mission.

Plusieurs activités d’un même entraînement sont sélectionnées explicitement. Un programme et ses activités peuvent être explicitement reliés à la même séance. Aucun regroupement ou rapprochement par date, nom, équipement ou contenu. Deux entraînements distincts le même jour restent possibles.

Une commande répétée sur les mêmes sources conserve la séance et son instant de fin si elle est déjà terminée. Une source ne peut être rattachée à une autre séance. Une reconfirmation ne peut ignorer une partie des sources initiales.

## Corrections et historique

- Modifier réellement un résultat d’un programme validé passe sa séance àNEEDS_CONFIRMATION et retire sa contribution. Une écriture strictement identique ne l’invalide pas.
- Repasser un exercice à«terminé» ne reconfirme pas automatiquement la séance : l’adhérent doit la confirmer à nouveau.
- Annuler ou supprimer du suivi une séance la retire du compteur ; la suppression est logique. Les activités et programmes sources ne sont jamais effacés par Badges.
- Les trophées obtenus et leur date d’attribution restent acquis, même si la progression actuelle redescend. La collection complète peut donc coexister avec moins de10 séances actuellement comptées ; l’interface l’explique.
- Une reconfirmation réutilise la même identité. Les dates historiques des trophées ne sont jamais remplacées.

L’instant d’attribution est la date serveur de la transaction d’attribution, pas une date rétrospective inventée. Les données anciennes ne sont pas automatiquement déclarées terminées. Le champ de fixture`activities.completed_at` est ignoré.

La réalisation physique n’est pas vérifiée par un capteur : il s’agit d’une déclaration authentifiée de l’adhérent, confrontée aux données sportives existantes. Aucun simple clic«obtenir un badge» n’existe.
