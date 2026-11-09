# Plat préparé et portions consommées

Les grammes enregistrés décrivent désormais explicitement **le plat entier**. `portions` désigne les portions préparées ; `consumedPortions` désigne la quantité consommée. Le serveur calcule chaque indicateur consommé avec `total du plat × portions consommées / portions préparées`. Les calculs utilisent les instantanés nutritionnels du repas avec BigDecimal ; les arrondis à deux décimales servent uniquement à l'affichage. `dishTotals` expose les valeurs du plat et `totals` les valeurs consommées. Le bilan journalier additionne `totals`.

## Migration pgAdmin obligatoire

La nouvelle version du backend nécessite `database/migrations/add_consumed_meal_portions.sql`. La base locale habituelle n'a pas été modifiée pendant cette étape.

1. Arrêter le backend dans son terminal. Dans pgAdmin, sélectionner **fitness_franchise** et ouvrir **Tools → Query Tool** avec le propriétaire du schéma (par exemple postgres).
2. Charger **database/migrations/add_consumed_meal_portions.sql** via **Open File**. Les migrations nutrition/catalogue précédentes doivent déjà être appliquées.
3. Exécuter tout le fichier avec **F5**. Vérifier le `COMMIT`. En cas de transaction abandonnée après une erreur, exécuter `ROLLBACK;` avant de corriger et recommencer.
4. Redémarrer le backend avec le code à jour, puis recharger le frontend. Il faut appliquer la migration avant de lancer la nouvelle version du backend.

Le script ajoute `consumed_portions` puis initialise **chaque ancien repas** avec `consumed_portions = portions`. Ainsi, un ancien plat enregistré avec 2 portions reste entièrement compté : son total ne devient pas la moitié après migration. Le script ne modifie ni les aliments ni les références historiques. Il est transactionnel et réexécutable ; une nouvelle exécution ne réinitialise pas les valeurs déjà renseignées.

Vérification en lecture seule :

```sql
SELECT id, name, portions AS portions_preparees, consumed_portions AS portions_consommees
FROM public.meals
ORDER BY id;
```

Les deux quantités doivent être strictement positives, au plus 20, avec deux décimales maximum. La quantité consommée ne peut pas dépasser la quantité préparée. Le serveur et la contrainte PostgreSQL vérifient cette relation. Une ancienne requête API sans `consumedPortions` conserve le comportement précédent : tout le plat est consommé.

## Interface

- Une seule recherche de catalogue par repas, résultats avec état cru/cuit et ajout au clavier (Entrée ou navigation avec Tab).
- Liste compacte d'aliments, champ **Quantité pour le plat entier (g)**, valeurs calculées par ligne. Sur mobile, les lignes deviennent de petites cartes. **Détails** contient la source et les valeurs pour 100 g.
- Les champs **Portions préparées** et **Portions consommées** sont distincts. Les modifier ne change pas les grammes saisis. L'aperçu montre le **Total du plat** et le **Total consommé** avant confirmation.
- Une recette préremplit les quantités pour le nombre de portions à préparer choisi, avec une portion consommée par défaut. L'adhérent ajuste ensuite la consommation.
- Le journal présente les valeurs consommées, avec la composition repliée. Ajouter/Enregistrer sont orange, Modifier secondaire et Supprimer rouge discret avec confirmation.
- Le bilan indique les données partielles, dont le nombre de repas sans aucune donnée nutritionnelle. Les raccourcis Aujourd'hui, Jour précédent et Jour suivant agissent sur la date consultée.

## Scénario fictif reproductible

1. Ouvrir Ma nutrition sur une date vide. Ajouter **Plat fictif 579 kcal**.
2. Rechercher **riz**, choisir **Riz blanc long grain non enrichi (cru)** et saisir **140 g**.
3. Rechercher **courgette**, choisir la référence crue et saisir **400 g**.
4. Indiquer **2 portions préparées** et **1 portion consommée**. Vérifier : **579 kcal pour le plat**, **289,5 kcal pour la consommation**. Les 140 g et 400 g restent inchangés.
5. Enregistrer puis faire **F5** : le repas et le bilan affichent **289,5 kcal**, avec 1 portion consommée sur 2 préparées.
6. Modifier le repas : passer à **2 portions consommées**. L'aperçu puis le bilan après enregistrement affichent **579 kcal**. Faire F5 et vérifier.
7. Passer à **0,5 portion consommée** : **144,75 kcal** ; enregistrer et recharger. Essayer 3 portions consommées pour 2 préparées : l'erreur doit empêcher l'enregistrement.
8. Vérifier un ancien repas : ses portions préparées et consommées sont égales et son ancien total est conservé. Un repas sans aliments reste modifiable et est signalé dans le bilan partiel.

## Vérifications exécutées

Tests frontend : exemple 579/2, valeurs manquantes, agrégation des totaux consommés, compatibilité des anciens repas et navigation entre dates. Tests Spring Boot/PostgreSQL : calcul serveur, persistance par connexion indépendante, validation du ratio, refus d'accès d'un second compte et édition d'un ancien instantané sans modification du total.

La migration a été appliquée sur une base isolée contenant auparavant un repas fictif de 579 kcal préparé en 2 portions : elle a conservé les aliments et initialisé les portions consommées à 2. Le parcours Chromium réel a vérifié ajout, modification et F5 à 289,5 / 579 / 144,75 kcal, ainsi que l'absence de débordement à 320, 375, 640 et 1000 px. Aucun repas préexistant de `fitness_franchise` n'a été modifié.

Contrôles finaux : build et lint frontend réussis, **68 tests frontend** réussis ; **118 tests backend** réussis, **7 tests historiques ignorés**, aucun échec. Les données fictives ont été supprimées et le cluster temporaire arrêté. La nouvelle migration n'a pas été appliquée à la base habituelle.
