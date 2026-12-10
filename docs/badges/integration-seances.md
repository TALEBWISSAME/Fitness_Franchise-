# Contrat validé — intégration des séances

## Accord et mise en œuvre

Les programmes actuels portent une date et un seul résultat par exercice. Ils représentent une réalisation datée, pas un modèle avec historique de répétitions. Contrat validé : **un programme actuel = une occurrence de séance** ; un nouvel entraînement nécessite un nouveau programme. Aucun exercice terminé ne déclenche seul un badge. La fin doit être explicitement confirmée par l’adhérent, après contrôle serveur de tous les résultats, sur une même date effective passée ou courante.

Les activités sont des lignes par équipement. Contrat validé : l’adhérent sélectionne explicitement les lignes d’une même séance, sur une même date effective, puis confirme sa terminaison. Le serveur vérifie propriétaire, dates non futures et durées positives. Il est possible de relier explicitement un programme à ces activités : une seule séance canonique compte. Aucun rapprochement par nom/date. Une source déjà rattachée ne peut produire une deuxième séance ; demandes contradictoires refusées409.

Nouvelles tables propres aux badges : `badge_sessions` (propriétaire, état, date effective et instant serveur de fin), `badge_session_activities` (activité unique), `badge_session_programs` (programme unique). Aucun reclassement des données historiques. Annulation/suppression logique retirent la séance du compteur ; les trophées et leurs dates restent conservés. Une correction des résultats du programme rend la séance à reconfirmer. Les lignes sources ne sont jamais modifiées par la validation Badges.

## Trois fichiers partagés : autorisation spécifique reçue

| Fichier | Modification proposée | Impact et risques | Tests |
| --- | --- | --- | --- |
| `frontend/src/pages/ActivitiesPage.jsx` | Un import et un panneau autonome Badges de sélection/confirmation des activités réelles ; aucun changement du formulaire ni du journal existant ; absent en démo activités | Nouvelle commande explicite de fin ; éviter toute confusion entre enregistrement et terminaison | Activité prévue non comptée, sélection multiple→une séance, doublon, autre compte, annulation, responsive |
| `frontend/src/components/training/TrainingWorkspace.jsx` | Un import et un panneau autonome en fin de détail du programme, visible uniquement à l’adhérent ; aucune navigation modifiée | Confirmation distincte de100% des exercices ; aucun contrôle supplémentaire côté coach | Un exercice insuffisant, tous terminés sans confirmation non comptés, confirmation réelle, programme déjà compté |
| `backend/src/main/java/com/fitnessfranchise/backend/training/TrainingService.java` | Injecter un petit service Badges de coordination ; dans `saveResult`, verrouiller l’adhérent avant écriture et invalider la validation de séance si le résultat a réellement changé | Verrou transactionnel court, ordre identique à Badges ; aucune règle de rôle/propriété ou réponse API modifiée | Requête idempotente conserve la validation ; correction réelle l’invalide ; concurrence correction/fin/sync et non-régression coaching |

Le reste du code, les routes et les migrations nouvelles appartiennent à Badges. Aucune modification du modèle de programme ni de `training_results`. Pas de trigger sur les tables Coaching/Activités. Pas de modification Santé/Nutrition, authentification globale, profil partagé ou navigation.

Accord explicite de Meriem reçu : « Oui, j’autorise ces trois modifications et ce contrat », confirmé pour la branche d’intégration et health_test:55433. Les trois modifications sont appliquées et testées. Aucune installation sur la base habituelle.

La modification réelle se limite à8lignes dans TrainingService et aux imports/points de montage des deux panneaux frontend (les numéros/statistiques Git sont fournis dans le rapport local). Les API Coaching, les règles de création de programme, les formulaires de résultat, le style et la navigation restent inchangés. Aucun trigger n’est ajouté aux tables Coaching/Activités.

Pour Lamia : examiner le verrou par adhérent avant `training.saveResult`, puis l’invalidation conditionnelle après une modification réelle. L’écriture identique conserve la validation. Le contrat actuel n’introduit aucun modèle réutilisable ni nouvelle table de résultats par occurrence ; cela demanderait une mission distincte si l’équipe le souhaite.
