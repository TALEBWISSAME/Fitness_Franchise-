> Livraison actuelle : utiliser [le guide commun Sprint 3](../../database/MIGRATION_SPRINT3.md) et son SQL complet. Les constats datés ci-dessous décrivent les étapes historiques de validation.

# Dossier santé — validation locale

Implémentation dans « Mon espace Santé », avec les vues « Mon dossier » et « Partage avec mon coach ». Les informations sont privées par défaut ; le partage réel sélectif est décrit dans [docs/sante](../sante/README.md).

## Installation sur la base locale choisie

Les migrations sont manuelles, comme dans le reste du projet. `ddl-auto=validate` est conservé. La base habituelle n'a pas été modifiée pendant le développement. Le serveur déjà lancé doit être redémarré pour charger les nouvelles classes.

Depuis la racine du dépôt, dans PowerShell, sur une base contenant déjà le schéma Sprint 2 et `add_adherent_profile_fields.sql` :

```powershell
& 'C:/Program Files/PostgreSQL/18/bin/psql.exe' -h localhost -p 5432 -U postgres -d fitness_franchise -v ON_ERROR_STOP=1 -f database/migrations/add_health_record.sql
```

Le mot de passe demandé est celui du propriétaire PostgreSQL. Le script est additif, transactionnel, réexécutable et accorde les droits à `fitness_app`. Il ne contient aucune donnée de santé.

Terminal backend (arrêter d'abord l'ancien serveur 8080 dans son terminal) :

```powershell
cd backend
$secretSprint3 = Read-Host 'Mot de passe PostgreSQL local' -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $secretSprint3).Password
.\mvnw.cmd spring-boot:run
# Alternative si Maven est installé dans le PATH (exécuter une seule commande) :
# mvn spring-boot:run
```

Ces commandes s’exécutent depuis `backend`. Note locale : le wrapper a échoué dans l’environnement PowerShell de Meriem ; dans ce cas, utiliser `mvn` après avoir installé Maven dans le `PATH`.

Terminal frontend (inutile si Vite est déjà lancé sur 5173) :

```powershell
cd frontend
npm.cmd run dev
```

## Parcours navigateur exact

1. Ouvrir `http://localhost:5173`, créer un compte **fictif** `sante-a@example.test`, puis se connecter. Ouvrir « Mon profil » et descendre à « Espace santé » → « Mon dossier ».
2. Saisir 170 cm et 65 kg, puis « Enregistrer les mesures ». Ajouter deux blessures distinctes (« Blessure fictive A », « Blessure fictive B »), deux allergies fictives et deux limitations fictives dans leurs sections respectives.
3. Modifier un élément de chaque section avec « Modifier » → « Enregistrer ». Supprimer un autre élément de chaque section et confirmer. Vérifier que les autres éléments sont conservés. « Annuler » doit abandonner une modification non enregistrée.
4. Recharger avec F5. La navigation de l'application revient à l'accueil : rouvrir « Mon profil » → « Mon dossier ». Vérifier les mesures et les trois éléments restants. Fermer puis rouvrir l'onglet et refaire cette lecture.
5. Effacer le poids, enregistrer et recharger : il doit rester vide, sans effacer la taille. Essayer une taille de 301, un poids négatif et un élément vide : l'enregistrement doit être refusé.
6. Dans les outils développeur → Réseau, relever l'identifiant `id` d'un élément dans la réponse `GET /api/me/health`. Se déconnecter.
7. Dans une fenêtre privée, créer et connecter `sante-b@example.test`. Son dossier doit être vide. Ajouter une mesure fictive ; elle ne doit pas changer le dossier A.
8. Pour vérifier le contrôle serveur, ouvrir la console sur la page de B et exécuter le code ci-dessous, en remplaçant `123` par l'identifiant relevé chez A. Les deux écritures doivent renvoyer **404**. `GET /api/me/health?adherentId=...` doit toujours renvoyer uniquement le dossier B. Reconnecter A pour vérifier que son élément est intact.
9. Ouvrir « Partage avec mon coach » : le message indique l'indisponibilité du partage. Aucune donnée n'est partagée.

```javascript
const idA = 123 // identifiant fictif relevé chez A
async function tentative(method, body) {
  const csrf = await fetch('http://localhost:8080/api/auth/csrf', { credentials: 'include' }).then(r => r.json())
  const response = await fetch(`http://localhost:8080/api/me/health/items/${idA}`, {
    method, credentials: 'include',
    headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
    body: body ? JSON.stringify(body) : undefined,
  })
  console.log(method, response.status)
}
await tentative('PUT', { category: 'INJURY', description: 'Tentative fictive B' })
await tentative('DELETE')
```

## Contrat API livré

Session et CSRF du projet, aucune identité propriétaire acceptée depuis le client.

| Route | Comportement |
| --- | --- |
| GET `/api/me/health` | `{heightCm, weightKg, items:[{id, category, description}]}` du compte connecté |
| PUT `/api/me/health` | Remplace les deux mesures ; `null` efface une mesure |
| POST `/api/me/health/items` | Crée un élément, retourne 201 et son ID |
| PUT `/api/me/health/items/{id}` | Modifie un élément appartenant au compte connecté |
| DELETE `/api/me/health/items/{id}` | Supprime un élément appartenant au compte connecté, retourne 204 |

Catégories : `INJURY`, `ALLERGY`, `LIMITATION`. Description non vide, 300 caractères maximum. Mesures positives, deux décimales maximum ; taille ≤ 300 cm, poids ≤ 700 kg. Élément absent ou appartenant à autrui : 404. Sans session : 401 ; écriture sans CSRF : 403. DELETE est autorisé par CORS uniquement pour les routes santé.

## Partage : coordination nécessaire pour #43–#47

L’intégration actuelle dispose de rôles MEMBER/COACH et de `coach_members`, fournis par le travail de l’équipe. Le partage individuel médical et nutritionnel, privé par défaut et révocable, est maintenant implémenté et testé sur la base isolée. Les modifications médicales révoquent les autorisations concernées ; le trigger approuvé uniquement sur la base isolée empêche leur réactivation après A → B → A.

Voir [la validation Santé actuelle](../sante/validation.md), [l’architecture](../sante/architecture-partage.md) et [la coordination avec Lamia](../sante/coordination-rattachement.md). Le montage du composant coach dans sa navigation et l’installation sur la base d’équipe restent à coordonner. Les résultats ci-dessous décrivent la version historique, pas les tests actuels.

## Vérifications exécutées

- Build et lint frontend ; tests du client API existant.
- Suite backend complète : 115 tests recensés, 108 réussis, 7 tests historiques PostgreSQL ignorés, aucun échec. Inclut validation, session, CSRF, identité de session et prévol CORS DELETE.
- PostgreSQL 18 isolé sur `localhost:55433/health_test`, créé dans un répertoire temporaire : migrations existantes puis nouvelle migration, fixtures exclusivement fictives, lecture après nouvelle connexion JDBC, CRUD multiple et isolation des propriétaires.
- Test Spring Boot + PostgreSQL avec inscription et connexion réelles de deux comptes fictifs, lecture persistée et refus HTTP 404 des modifications/suppressions croisées. Comptes de test supprimés en fin de scénario.
- Le parcours visuel F5 ci-dessus reste à exécuter manuellement : aucun navigateur automatisé n'a été utilisé.

Le frontend compte 51 tests réussis. La réexécution de la migration santé sur la base temporaire a également été vérifiée. Le serveur PostgreSQL temporaire a été arrêté après validation ; la base habituelle et les serveurs déjà lancés ont été conservés.

Pour rejouer les tests PostgreSQL, créer un cluster **jetable** PostgreSQL sur le port 55433 (authentification locale de test), puis une base `health_test`. Y appliquer, dans cet ordre, `database/tests/health_bootstrap.sql`, `database/migrations/tables.sql`, `database/migrations/add_adherent_profile_fields.sql` et `database/migrations/add_health_record.sql`. Ne pas utiliser le bootstrap sur une base existante. Dans le terminal backend :

```powershell
$env:HEALTH_TEST_DB_URL = 'jdbc:postgresql://localhost:55433/health_test'
.\mvnw.cmd test
# Alternative si Maven est installé dans le PATH :
# mvn test
```

Les autres tests PostgreSQL historiques restent conditionnés par `RUN_POSTGRES_TESTS` et n'ont pas été activés sur la base habituelle.
