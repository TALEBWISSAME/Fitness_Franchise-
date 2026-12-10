# Composition, valeurs nutritionnelles et édition du journal

**Version actuelle :** la saisie manuelle a été remplacée par le catalogue PostgreSQL. Voir [nutrition-catalogue.md](nutrition-catalogue.md) pour les nouvelles migrations, la source USDA, le formulaire de sélection et les instantanés historiques. Les descriptions de saisie manuelle ci-dessous documentent la version précédente et les données anciennes conservées.

Les repas conservent leur nom, leur date et leur type. Ils enregistrent désormais un nombre de portions et une liste d'aliments : nom, grammes et valeurs facultatives pour 100 g (kcal, protéines, glucides, lipides). Ces valeurs sont des données saisies par l'utilisateur, conservées avec le repas ; aucune table de valeurs nutritionnelles non sourcée n'est inventée. Elles sont à renseigner à partir d'un emballage ou d'une source choisie par l'utilisateur.

Les calculs utilisent `grammes × valeur pour 100 g / 100`, sans arrondi intermédiaire. L'affichage est arrondi à deux décimales. Le bilan du jour additionne les quantités de **toutes les portions enregistrées**, sans les multiplier une seconde fois par le nombre de portions. Les valeurs inconnues restent « Non renseigné ». Chaque indicateur est marqué « Total partiel » dès qu'il additionne des valeurs connues tout en omettant au moins un aliment inconnu ; un ancien repas sans aliment est également considéré comme inconnu. Un journal vide affiche zéro.

## Appliquer la migration dans pgAdmin

La base habituelle n'a pas été modifiée pendant le développement. Les essais utilisent uniquement un cluster PostgreSQL temporaire sur le port 55433.

1. Ouvrir pgAdmin et se connecter au serveur local.
2. Dans **Databases**, sélectionner la base **fitness_franchise**. Vérifier le nom de la base et utiliser son propriétaire (par exemple `postgres`).
3. Ouvrir **Tools → Query Tool** pour cette base.
4. Utiliser **Open File** pour charger `database/migrations/extend_meal_nutrition.sql` depuis le dépôt. La table `meals` de `add_meals.sql` doit déjà exister.
5. Exécuter tout le script avec **Execute / F5**. Le résultat doit indiquer `BEGIN`, `ALTER TABLE`, `GRANT`, `COMMIT`. En cas d'erreur, exécuter `ROLLBACK;` et corriger la cause avant de recommencer.
6. Rafraîchir **Schemas → public → Tables → meals → Columns** : `portions` et `foods` doivent apparaître. Vérification possible dans le Query Tool :

```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'meals'
ORDER BY ordinal_position;
```

7. Redémarrer le backend pour charger les nouvelles routes et classes. Conserver `ddl-auto=validate`. Le frontend Vite charge ses modifications automatiquement.

La migration est additive, transactionnelle et réexécutable. Les repas existants reçoivent `portions = 1`, `foods = []` ; leurs noms, dates et types ne changent pas. Les droits UPDATE et DELETE sont ajoutés à `fitness_app`. Aucune donnée de test n'est insérée par la migration.

## Parcours de test avec données exclusivement fictives

1. Se connecter avec un compte fictif A et ouvrir **Ma nutrition**. Choisir une date vide.
2. Ajouter « Repas fictif », puis **Ajouter un aliment**. Nom : « Aliment fictif A », quantité : **150 g**, calories pour 100 g : **120**, protéines : **10**, glucides : **0**, lipides : vide. L'aperçu doit afficher **180 kcal**, **15 g** de protéines, **0 g** de glucides et **Non renseigné** pour les lipides.
3. Ajouter « Aliment fictif B », **50 g**, laisser toutes ses valeurs pour 100 g vides. L'aperçu conserve les valeurs connues et indique **Total partiel**. Enregistrer, faire **F5** : quantités, portions, valeurs et bilan sont conservés à la même date.
4. Cliquer **Modifier** sur le repas. Remplacer les 150 g du premier aliment par **100 g** et enregistrer. Le bilan doit devenir **120 kcal**, **10 g** de protéines et rester partiel. Faire F5 pour vérifier à nouveau.
5. Cliquer **Supprimer**, puis annuler la confirmation : le repas reste présent. Confirmer ensuite la suppression : le repas disparaît et ses valeurs sont retirées du bilan. Si c'était le dernier repas, les quatre indicateurs reviennent à zéro. Faire F5.
6. Dans **Trouver une recette**, sélectionner Poulet, Riz et Courgette. Sur « Poulet, riz et courgette », choisir **1 portion** puis **Ajouter à mon journal**. Le formulaire doit contenir **125 g de poulet**, **70 g de riz cru**, **100 g de courgette**. Le poids d'une courgette est indicatif ; ajuster les grammes avant d'enregistrer. Les valeurs pour 100 g restent vides tant qu'elles ne sont pas renseignées.
7. Modifier le nombre de portions dans le formulaire : les grammes sont ajustés au prorata. Revenir à une portion, modifier une quantité manuellement, enregistrer puis faire F5 : les quantités réellement enregistrées doivent être retrouvées.
8. Ouvrir un ancien repas ne contenant qu'un nom. Il reste lisible, avec des valeurs « Non renseigné », et peut être renommé ou enrichi d'aliments.
9. Avec un compte fictif B dans une fenêtre privée, consulter la même date : les repas de A doivent être absents. Les routes PUT et DELETE d'un ID appartenant à A doivent renvoyer **404** sous la session B ; les tests PostgreSQL automatisés couvrent ces tentatives.

Les poids des aliments à l'unité sont des estimations explicites (courgette 200 g, tomate 120 g, œuf 50 g, concombre 300 g, banane 120 g), ajustables avant enregistrement ; les ml de lait sont convertis approximativement en grammes. Le riz et les pâtes sont pesés crus, les pois chiches cuits. Les quantités affichées sur les fiches recette restent celles de la recette de base ; le champ « Portions à ajouter » détermine le préremplissage du journal.

## Contrat et contrôles

- `GET /api/me/meals?date=...` renvoie aussi `portions` et `foods`.
- `POST /api/me/meals` et `PUT /api/me/meals/{id}` acceptent ces champs. Une requête ancienne sans eux reste acceptée comme repas sans aliments, une portion.
- `DELETE /api/me/meals/{id}` renvoie 204. Propriétaire toujours issu de la session ; élément absent ou appartenant à autrui : 404. Session et CSRF obligatoires pour les écritures.
- Maximum 50 aliments, noms de 100 caractères, grammes positifs, valeurs pour 100 g positives ou nulles (zéro accepté). Deux décimales maximum. Portions entre 0,01 et 20. Les valeurs pour 100 g sont conservées dans PostgreSQL JSONB avec le repas ; les totaux sont recalculés à la lecture dans l'interface, à partir de ces données persistées.
- Tests unitaires : proportionnalité, totaux partiels indépendants par indicateur, zéro distinct d'une valeur inconnue, repas anciens et portions de recettes. Tests serveur : validation, CSRF, CORS DELETE, édition/suppression réservées au propriétaire et persistance par une connexion PostgreSQL indépendante.

Validation exécutée : build et lint frontend réussis, 65 tests frontend réussis ; 115 tests backend réussis et 7 tests historiques ignorés, aucun échec. Le parcours Chromium avec API réelle et données fictives a vérifié 180 kcal, les totaux partiels, deux rechargements, modification, annulation puis confirmation de suppression, portions de recette et refus PUT/DELETE depuis un deuxième compte. Formulaires et boutons contrôlés à 320, 375 et 640 px. Migration réexécutée sur la base temporaire sans perte ; comptes fictifs supprimés et cluster de test arrêté ensuite.
