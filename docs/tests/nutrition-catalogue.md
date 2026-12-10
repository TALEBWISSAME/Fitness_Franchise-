# Catalogue alimentaire PostgreSQL

La distinction entre plat préparé et consommation est décrite dans [nutrition-portions-consommees.md](nutrition-portions-consommees.md). La version actuelle requiert aussi `add_consumed_meal_portions.sql` et comptabilise seulement les portions consommées dans le bilan.

Le formulaire choisit désormais des références du catalogue puis des grammes. Les valeurs pour 100 g et la source sont en lecture seule. Le serveur résout chaque nouvel aliment par son identifiant, ignore les valeurs nutritionnelles soumises par le navigateur, calcule les totaux avec `BigDecimal` et conserve les références utilisées dans le JSONB du repas.

## Source vérifiable

Les 13 références initiales proviennent de **USDA National Nutrient Database for Standard Reference, Release 28 (2015)**, archive officielle :

https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip

Le script `seed_food_catalog.sql` contient le SHA-256 de l'archive téléchargée et, pour chaque ligne, le code NDB et la description originale anglaise. Vérification dans l'archive : `FOOD_DES.txt` contient le code et le nom ; `NUT_DATA.txt` contient les valeurs pour **100 g de partie comestible**, avec les codes nutriments **208** (kcal), **203** (protéines), **205** (glucides calculés par différence, fibres incluses selon la convention USDA), **204** (lipides totaux). Aucune conversion en glucides nets n'est effectuée.

Le riz cru NDB **20444** donne 365 kcal/100 g ; le riz cuit sans sel NDB **20445** donne 130 kcal/100 g. Il s'agit de références distinctes, jamais converties implicitement l'une vers l'autre. Le poulet est un blanc sans peau cru, le fromage de la recette est explicitement du cheddar, le lait est entier 3,25 %, les pois chiches sont cuits. Les noms affichés précisent ces choix. Les références de légumes crus correspondent à une pesée avant cuisson dans les recettes. Les poids d'ingrédients à l'unité restent indicatifs et ajustables.

Chaque aliment stocke `id`, nom, état, lien d'ingrédient de recette (`recipe_key`), quatre valeurs nullable, description de source et URL. Le remplissage conserve les valeurs disponibles, y compris les vrais zéros ; il ne remplace jamais une absence par zéro. Les 13 références choisies disposent actuellement des quatre valeurs ; les scénarios de valeur absente utilisent une fixture fictive sur la base isolée, sans altérer les références USDA.

## Ordre dans pgAdmin

Sur une installation neuve, appliquer les migrations historiques du projet avant celles-ci. Pour la nutrition, l'ordre est :

1. `database/migrations/add_meals.sql` (si non appliqué).
2. `database/migrations/extend_meal_nutrition.sql` (si non appliqué).
3. **`database/migrations/add_food_catalog.sql`**.
4. **`database/migrations/seed_food_catalog.sql`**.

Sur votre installation possédant déjà le journal composé, seuls **3 et 4** sont nouveaux.

Dans pgAdmin, sélectionner la base **fitness_franchise**, ouvrir **Tools → Query Tool** avec le propriétaire du schéma, puis **Open File** et **Execute / F5** pour chacun des scripts dans cet ordre. Vérifier le nom de la base avant chaque exécution. Le message doit terminer par `COMMIT`. Si une erreur laisse une transaction ouverte, lancer `ROLLBACK;` avant de corriger et recommencer.

Les scripts sont additifs et réexécutables. Le remplissage utilise `ON CONFLICT (id) DO NOTHING` : il ne remplace pas un catalogue déjà édité par l'équipe. `fitness_app` reçoit uniquement SELECT sur le catalogue. Aucune nouvelle donnée personnelle n'est créée. La base habituelle n'a pas été modifiée pendant le développement.

Vérifier ensuite :

```sql
SELECT id, name, state, calories, protein, carbs, fat, source
FROM public.food_catalog
ORDER BY name, state;
```

Redémarrer le backend avec les nouvelles classes. Vite recharge les changements frontend. Aucun appel à USDA n'est nécessaire au fonctionnement de l'application.

## Historique et sécurité

- `GET /api/foods` est réservé aux sessions connectées et expose le catalogue en lecture seule.
- Un nouvel aliment de repas envoie seulement `foodId` et `grams`. Le serveur récupère le nom, l'état et les quatre références depuis PostgreSQL. Il calcule les totaux du repas et les renvoie dans `totals` ; le bilan journalier utilise les instantanés validés par le serveur.
- L'instantané contient un identifiant de ligne `snapshotId`, le nom précis, les valeurs pour 100 g, la source et l'URL. Une mise à jour ultérieure du catalogue ne modifie pas un repas existant, même après F5.
- Lorsqu'on modifie les grammes d'une ligne historique, le client envoie son `snapshotId`. Le serveur retrouve cette ligne dans **le repas du compte connecté**, reprend les références sauvegardées et recalcule à la nouvelle quantité. Il ignore toute référence nutritionnelle ou source falsifiée dans la requête.
- Choisir explicitement une autre référence du catalogue remplace l'instantané de la ligne. Les anciens repas contenant uniquement un nom restent acceptés. Les anciennes lignes manuelles sans identifiant de catalogue restent visibles, avec une référence « Saisie manuelle historique » et un identifiant de ligne fourni à la lecture ; leurs grammes restent modifiables sans perdre leurs valeurs d'origine.
- PUT et DELETE restent filtrés par compte. Les données d'un autre compte ne peuvent servir à récupérer ou forger un instantané. Les nouvelles saisies libres de valeurs pour 100 g ne sont plus acceptées.

## Vérification navigateur

1. Avec un compte fictif, ouvrir Ma nutrition sur une date vide, ajouter un repas puis **Ajouter un aliment**.
2. Rechercher **riz**. Le catalogue doit proposer deux références, **cru** et **cuit**, et aucun champ de saisie de calories/protéines/glucides/lipides.
3. Choisir le riz cru et saisir **70 g** : **255,5 kcal**. Saisir **140 g** : **511 kcal**. Consulter « Source et valeurs pour 100 g » pour retrouver le code NDB et les 365 kcal de référence.
4. Choisir le riz cuit : **140 g → 182 kcal**. Enregistrer, faire **F5**, vérifier la quantité, l'état et les valeurs enregistrées. Modifier la quantité puis enregistrer à nouveau.
5. Dans Trouver une recette, sélectionner Poulet, Riz et Courgette, choisir une portion puis Ajouter à mon journal. Les références du catalogue doivent être préremplies, avec 125 g de poulet, 70 g de riz cru et 100 g de courgette. Ajuster les grammes, enregistrer, faire F5.
6. Dans un ancien repas, modifier le nom ou les grammes d'une ancienne ligne manuelle : l'historique reste lisible et modifiable. La suppression conserve sa confirmation.

Les vérifications de valeurs manquantes et de changement de catalogue sont faites avec des fixtures fictives dans le cluster PostgreSQL isolé : valeur nulle affichée « Non renseigné », zéro affiché `0`, total partiel lorsqu'une autre ligne contient une valeur connue, puis modification du catalogue et relecture du même repas pour confirmer la stabilité de l'instantané.

## Diagnostic du serveur local

**État vérifié après reprise :** le backend relancé par l'utilisateur répond sur 8080, la route authentifiée `/api/foods` renvoie 200 et **13 références USDA**. Les trois scripts ont ensuite été appliqués dans pgAdmin : `portions` et `foods` existent, le catalogue est rempli et DELETE est autorisé. Aucun script supplémentaire n'est nécessaire pour cet état.

Le parcours Chromium a été exécuté directement sur **fitness_franchise, localhost:5432**, via le backend normal **localhost:8080**, avec un compte et un repas fictifs dédiés : recherche de riz, sélection du cru, 70 g, enregistrement puis F5. Résultats persistés : **255,5 kcal, 4,991 g de protéines, 55,965 g de glucides et 0,462 g de lipides**, affichés à deux décimales (4,99 / 55,97 / 0,46). Le serveur renvoie les mêmes valeurs calculées dans `totals`. La suppression du repas fictif renvoie 204 et sa disparition a été vérifiée par une nouvelle lecture. Le compte fictif et son repas ont été nettoyés ensuite. Les repas préexistants n'ont pas été modifiés.

Les observations ci-dessous décrivent le diagnostic **avant** cette application des scripts.

Le frontend utilise `requestApi('/foods')` avec la base `http://localhost:8080/api`, soit **GET http://localhost:8080/api/foods**. La route Spring est **`@GetMapping("/api/foods")`** dans `FoodCatalogController`. Le backend du port 8080 a été redémarré avec le paquet courant ; `/api/health` répond 200. Les sessions précédentes doivent être reconnectées.

Inspection en lecture seule de `fitness_franchise` sur le port 5432 : `meals` existe, `portions` et `foods` sont absentes, `food_catalog` est absente. `add_food_catalog.sql` et son remplissage ne sont donc pas appliqués à cette base. Pour cet état précis, exécuter **extend_meal_nutrition.sql → add_food_catalog.sql → seed_food_catalog.sql** dans pgAdmin. Aucune de ces migrations n'a été exécutée sur la base habituelle par l'agent. Le test navigateur complet a utilisé la base isolée, distincte de `fitness_franchise`.

Inspection suivante pendant la session : la table `food_catalog` a été créée sur la base habituelle mais reste vide ; l'extension `portions`/`foods` n'est toujours pas appliquée. `fitness_app` ne possède ni UPDATE ni DELETE sur `meals` (propriétaire : postgres). Cela bloque la suppression des repas existants. Le prévol CORS DELETE répond désormais 200 sur le backend à jour. Exécuter les trois scripts dans l'ordre ci-dessus reste sûr : création et remplissage sont réexécutables ; l'extension ajoute également les droits manquants. Il faut les exécuter en tant que propriétaire dans pgAdmin.

Validation finale : build/lint, 65 tests frontend et 117 tests backend réussis, 7 tests historiques ignorés. Chromium a vérifié recherche riz cru/cuit, 70/140 g et quatre macros, nul/zéro/partiel, préremplissage recette, F5 et isolation des comptes. Une suppression a aussi été vérifiée après une erreur simulée : message près de la carte, nouvelle confirmation, suppression effective et bilan remis à jour. Les boutons des cartes reprennent `profile-save-button` : orange, 44 px de haut, police 12 px comme dans Mon profil. Aucun repas de la base habituelle n'a été supprimé pour ces tests.
