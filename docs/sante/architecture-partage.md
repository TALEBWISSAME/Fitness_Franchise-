# Architecture du dossier et du partage

## Architecture conservée

React, Spring Boot, sessions/CSRF, `AccountStore`, records Java et `JdbcTemplate`. Les contrats du dossier personnel restent identiques. Les champs enrichis continuent d’utiliser `description` (300 caractères, libellés inclus), avec retour à l’édition libre pour les textes anciens. Pas de nouvelle architecture d’historique de poids.

`MedicalRecordService` réserve désormais le dossier personnel au rôle `MEMBER` relu en base. Les contrôleurs ne prennent jamais d’identifiant propriétaire libre. La consultation coach passe exclusivement par un service et un DTO distincts, sans commande d’écriture.

## Tables additives

| Table | Clé et portée |
| --- | --- |
| `health_measurement_shares` | adhérent + coach + champ (`heightCm` ou `weightKg`), référence au dossier avec suppression en cascade |
| `health_item_shares` | entrée médicale + coach, référence à `health_items` avec suppression en cascade ; propriétaire déduit de l’entrée |
| `health_nutrition_shares` | adhérent + coach + autorisation (`calories`, `protein`, `carbs`, `fat`, `goals`, `history`) |

Chaque ligne comprend la date d’activation. Les clés empêchent les doublons. Les tables sont initialement vides. Une absence de ligne signifie privé ; aucun champ global n’active implicitement d’autres consentements. Les nouvelles tables accordent leurs droits au rôle applicatif existant, sans changer l’authentification.

## API

| Méthode et route | Fonction |
| --- | --- |
| GET `/api/me/health` | Dossier personnel inchangé |
| PUT `/api/me/health` | Mesures personnelles ; révocation des seules mesures réellement modifiées |
| POST/PUT/DELETE `/api/me/health/items…` | CRUD personnel ; modification révoque le partage, suppression le retire en cascade |
| GET `/api/me/health/sharing` | Disponibilité, coach courant et ensembles des autorisations effectives |
| PUT `/api/me/health/sharing/measurements/{field}` | Choix indépendant pour taille/poids |
| PUT `/api/me/health/sharing/items/{id}` | Choix pour une entrée appartenant au membre |
| PUT `/api/me/health/sharing/nutrition/{field}` | Choix d’un indicateur, des objectifs ou de l’historique |
| POST `/api/me/health/sharing/revoke` | Révocation globale médicale et nutritionnelle |
| GET `/api/coach/health/members` | Adhérents réellement rattachés au coach connecté |
| GET `/api/coach/health/members/{memberId}` | DTO filtré, lecture seule et `Cache-Control: no-store` |

Une modification de consentement reçoit `{expectedCoachId, shared}`. Le serveur compare le coach attendu au rattachement verrouillé ; ce champ ne permet pas de choisir arbitrairement un destinataire. Une interface périmée reçoit 409. Sans session : 401 ; rôle interdit ou CSRF manquant : 403 ; donnée étrangère ou lien coach inexistant : 404.

## Nutrition : portée précise

Sans historique, seules les valeurs autorisées du **jour courant à Paris** sont transmises. Avec `history`, les six jours précédents s’ajoutent : sept jours au total, jamais une période libre demandée par le coach. L’historique n’autorise aucun indicateur supplémentaire.

`goals` n’expose que les objectifs des indicateurs autorisés. Sans indicateur partagé, les objectifs et les séries restent vides. Les valeurs inconnues, les vrais zéros et les marqueurs de total partiel proviennent des calculs existants.

`HealthSharingService` appelle **`NutritionService.history` et `NutritionService.goals`**, sans modifier leurs fichiers et sans recopier l’algorithme de somme ou de portions. Aucun repas, ingrédient, photo, recette privée, favori ou dénominateur de repas n’est inclus dans le DTO coach.

Ces autorisations portent sur les totaux vivants de la période autorisée : une correction du journal met à jour son total via le service Nutrition existant. Elles ne constituent pas une copie permanente du journal. Les règles de révocation après modification concernent les **informations médicales**, pas chaque variation des agrégats nutritionnels autorisés.

## Rattachement et concurrence

Le trigger approuvé pour la base isolée retire les consentements de l’ancien couple après un changement effectif ou une rupture dans `coach_members`. A → B → A ne restaure rien. Aucun programme, exercice, compte ou dossier n’est modifié par ce mécanisme.

Ordre de verrouillage : **rattachement d’abord**, puis permissions et données médicales. Les lectures coach verrouillent le rattachement en partage ; les activations, révocations et mutations médicales le verrouillent en mise à jour. Le changement de coach verrouille déjà cette même ligne avant le trigger. Les opérations sensibles sont transactionnelles, sans verrou consultatif concurrent ni changement des services de Lamia.

Une lecture déjà en cours peut terminer avec les informations précédemment autorisées ; la révocation attend sa fin, puis toute nouvelle lecture est filtrée. On ne peut pas effacer une information déjà reçue par le coach. Aucune mise en cache des nouvelles réponses ne prolonge l’accès.

Le service vérifie que le trigger attendu est présent et actif. S’il manque ou est désactivé : dossier personnel disponible, mais activations et lectures coach bloquées (503). La révocation globale reste possible. Une simple comparaison du coach courant n’est jamais utilisée comme substitut à la révocation persistante.

## Intégration avec Lamia

`CoachHealthView.jsx` accepte désormais `selectedMemberId`. Dans Coaching, `TrainingWorkspace.jsx` monte le composant en lecture seule à l’intérieur du dossier sélectionné, sans déplacer la grille/calendrier ni changer la navigation. La clé du composant change avec l’adhérent : anciennes requêtes annulées, ancienne fiche non réutilisée. Le sélecteur autonome n’est pas affiché dans cette intégration. Les réponses périmées après actualisation sont masquées.

L’autorisation explicite de Meriem couvre ce montage minimal. Le build normal inclut le composant ; il ne dépend pas de la page de développement. La variante autonome reste disponible avec son sélecteur pour le développement uniquement. Voir [la validation complète](../pr/integration-finale-20261208.md).

Aucun changement de TrainingPage, App.jsx, de la sidebar ou de la navigation globale. La migration sur la base habituelle et son trigger restent soumis à l’autorisation finale et à une exécution par le propriétaire des tables.
