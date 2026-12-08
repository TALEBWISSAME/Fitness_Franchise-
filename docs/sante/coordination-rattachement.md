# Validation spécifique — révocation sur le rattachement partagé

Script préparé : `database/migrations/enable_health_assignment_revocation.sql`.
**Accord explicite reçu : « Oui, uniquement sur la base isolée ».** Le script est installé et testé uniquement sur `localhost:55433/health_test`, puis réexécuté sans erreur. Aucune autorisation d’installation sur une autre base n’est présumée.

Prérequis : migration coaching `sprint3_training.sql` déjà présente, puis `add_health_sharing.sql` (trois nouvelles tables propres à Santé, initialement vides).

Le trigger `health_assignment_revocation` s’exécute après un changement effectif de `member_id`/`coach_id` ou une suppression de ligne dans `coach_members`. Il supprime uniquement les consentements Santé/nutrition de l’ancien couple adhérent–coach. Il ne modifie aucun rattachement, compte, dossier, repas ou programme. Une mise à jour sans changement de couple ne révoque rien. A → B → A ne restaure aucune autorisation.

La suppression des consentements fait partie de la transaction du rattachement : si celle-ci échoue, tout est annulé. Les services Santé verrouillent d’abord la ligne de rattachement, puis lisent/modifient leurs permissions. Le trigger utilise le même ordre de verrouillage (la ligne est déjà verrouillée par UPDATE/DELETE), sans verrou consultatif ni modification des services de Lamia.

Conséquences : une modification du rattachement attend la fin d’une lecture coach en cours ; les activations, révocations et changements concurrents sont sérialisés sur cette ligne. Les transactions doivent rester courtes. Le trigger ajoute trois suppressions indexées ; les tables possèdent leurs clés et références, sans dépendance de programmes sur ces consentements. Les droits DML nécessaires sont accordés à `fitness_app` sur les seules tables Santé.

En l’absence de trigger actif, le dossier personnel reste utilisable, mais le serveur bloque les nouveaux partages et les lectures coach. Une simple comparaison du coach courant ne remplace pas cette protection. Les refus ne sont pas présentés comme une intégration réussie.

Accord demandé : installer et tester **ce script uniquement sur la base isolée**. Aucune installation sur la base habituelle ; aucune modification d’un fichier de coaching, de navigation ou d’authentification globale. Une intégration dans la base de l’équipe nécessitera une coordination avec Lamia et une autorisation distincte.
