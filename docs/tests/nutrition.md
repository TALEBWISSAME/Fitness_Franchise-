# Ma nutrition — installation et test local

Pour la composition en aliments, les valeurs nutritionnelles, la modification et la suppression : voir [nutrition-composition.md](nutrition-composition.md). Appliquer aussi `extend_meal_nutrition.sql` après `add_meals.sql` avant de lancer la version actuelle du serveur.

Page disponible après connexion dans le menu latéral « Ma nutrition » et directement à `http://localhost:5173/#nutrition`. Thème et navigation réutilisés de Mon profil. Date du jour selon Europe/Paris. La date consultée reste dans l'adresse au rechargement. Aucun nom de repas n'est stocké dans le navigateur.

## Migration de la base locale

La base habituelle n'a pas été modifiée lors du développement. Sur votre base locale contenant déjà `public.adherents` (migration Sprint 2), appliquer **en tant que propriétaire du schéma** depuis la racine du dépôt :

```powershell
& 'C:/Program Files/PostgreSQL/18/bin/psql.exe' -h localhost -p 5432 -U postgres -d fitness_franchise -v ON_ERROR_STOP=1 -f database/migrations/add_meals.sql
```

Entrer le mot de passe PostgreSQL demandé. Le script crée uniquement `meals`, son index, sa séquence et les droits SELECT/INSERT de `fitness_app`. Il est transactionnel et réexécutable. Il n'insère aucune fixture. `ddl-auto=validate` reste inchangé et aucune migration automatique n'est activée.

Arrêter l'ancien backend dans son terminal, puis redémarrer avec les nouvelles classes. Dans un terminal à la racine du dépôt :

```powershell
cd backend
$env:DB_PASSWORD = '<mot de passe local fitness_app>'
$nutritionMaven = Get-ChildItem "$env:USERPROFILE/.m2/wrapper/dists" -Recurse -Filter mvn.cmd | Select-Object -First 1
& $nutritionMaven.FullName spring-boot:run
```

Maven déjà téléchargé est utilisé car le wrapper PowerShell de cet environnement échoue. Si Maven est disponible dans le PATH, `mvn.cmd spring-boot:run` convient également.

Dans un deuxième terminal à la racine du dépôt (inutile si Vite tourne déjà sur 5173) :

```powershell
cd frontend
npm.cmd run dev
```

## Parcours navigateur

1. Ouvrir `http://localhost:5173`. Créer et connecter un compte fictif A, par exemple `nutrition-a@example.test`. Ouvrir « Mon profil » puis « Ma nutrition » dans le menu latéral.
2. Vérifier que la date du jour est sélectionnée et que le message « Aucun repas enregistré pour cette date » apparaît si le journal est vide.
3. Cliquer « Ajouter un repas ». Vérifier que la date du repas reprend la date consultée. Soumettre sans nom : une erreur doit apparaître près du champ.
4. Saisir « Repas fictif A », choisir « Déjeuner » et enregistrer. Le repas et son type doivent apparaître. Faire F5 : la page, la date et le repas doivent être conservés.
5. Consulter une autre date : le repas A ne doit pas apparaître. Ajouter « Collation fictive » à cette date, choisir « Collation », enregistrer, puis faire F5. Revenir à la première date : seul le repas A apparaît.
6. Déconnecter A. Dans une fenêtre privée, créer et connecter un compte fictif B (`nutrition-b@example.test`). Ouvrir la même date : B ne doit voir aucun des repas de A. Ajouter « Repas fictif B » ; reconnecter A pour vérifier que ce repas reste propre à B.
7. Refaire ouverture/annulation du formulaire au clavier et sur un écran de 375 px : libellés, boutons, date et repas doivent rester accessibles.

Un repas enregistré avec une date différente de celle consultée affiche ensuite la date effective de ce repas. La liste n'affiche jamais simultanément plusieurs dates.

## Trouver une recette — catalogue local

Sept recettes sont définies dans `frontend/src/dev/recipes.js` et incluses dans le build de production. Aucun service externe ni calcul nutritionnel n'est utilisé. Les quantités indiquées correspondent au nombre de portions affiché. Les résultats utilisent la présence des ingrédients, sans gérer les quantités disponibles. Les recettes partageant au moins un ingrédient sélectionné sont classées par nombre croissant d'ingrédients manquants ; les recettes réalisables sont donc en premier. Aucune recette n'est proposée sans sélection.

Parcours vérifié dans Chromium avec l'API réelle et PostgreSQL isolé :

1. Dans Ma nutrition, sélectionner une date puis « Trouver une recette ».
2. Rechercher puis cocher **Poulet**, **Riz**, **Courgette**. Les sélections restent actives quand la recherche change. Vider la recherche pour revoir tous les ingrédients.
3. Vérifier que « Poulet, riz et courgette » est proposé avant « Poulet et riz aux légumes », qui indique la tomate manquante.
4. Cocher « Recettes réalisables uniquement » : seuls « Poulet, riz et courgette » et « Riz à la courgette » restent affichés.
5. Déplier les étapes puis cliquer « Ajouter à mon journal » sur une recette. Vérifier le nom et la date préremplis ; choisir le type et confirmer l'enregistrement dans le formulaire existant.
6. Faire F5 : le repas enregistré reste visible à la date choisie. Changer de date : il disparaît de la liste. Le catalogue et les ingrédients sélectionnés ne sont pas enregistrés dans le journal.
7. Effacer la sélection : le message invite à choisir un ingrédient. Cocher seulement Poulet avec le filtre des recettes réalisables : un message d'absence de résultat apparaît.

Le tri, les ingrédients manquants, le filtre et la recherche sans accents font aussi l'objet de tests Node. Le rendu des cartes et des boutons a été vérifié à 320, 375 et 640 px. Aucune nouvelle migration n'est nécessaire ; l'ajout au journal utilise toujours `POST /api/me/meals`.

## API repas

- `GET /api/me/meals?date=2026-11-08` : liste du compte connecté pour cette date uniquement. Date ISO obligatoire.
- `POST /api/me/meals` : `{ "name": "Repas fictif", "type": "LUNCH", "date": "2026-11-08" }`, réponse 201 avec ID, nom, type et date.
- Types : `BREAKFAST`, `LUNCH`, `DINNER`, `SNACK`. Nom obligatoire de 120 caractères maximum. Type et date obligatoires. Dates calendaires invalides refusées.
- Identité exclusivement issue de la session serveur ; aucun propriétaire fourni par le client n'est utilisé. Sans session : 401. Écriture sans CSRF : 403. La version actuelle ajoute PUT et DELETE, documentés dans `nutrition-composition.md`.

## Vérifications

Tests frontend (`npm.cmd run build`, `npm.cmd run lint`, tests Node) et tests backend (`mvn.cmd test`). `MealApiTest` vérifie authentification, CSRF, identité et validation. `MealPostgresTest` vérifie une écriture commitée, relue par une connexion indépendante, le filtrage par date et l'isolation A/B même avec un paramètre propriétaire falsifié.

Le test PostgreSQL s'active avec `NUTRITION_TEST_DB_URL=jdbc:postgresql://localhost:55433/health_test` sur le cluster temporaire déjà utilisé pour la santé, avec `add_meals.sql` appliqué. Il ne doit pas viser la base habituelle. Ses comptes fictifs sont supprimés en fin de scénario.

Vérifications réalisées : build et lint frontend, 58 tests Node réussis, suite backend (112 réussis, 7 tests historiques ignorés, aucun échec), test PostgreSQL nutrition et parcours Chromium avec API réelle. Deux comptes fictifs distincts ont confirmé la persistance après F5, l'isolation des dates et l'isolation des adhérents. Formulaire, annulation et focus clavier vérifiés à 320, 375 et 640 px. La réexécution de la migration a aussi été vérifiée. Le cluster de test a été arrêté après validation ; la base locale habituelle reste inchangée.
