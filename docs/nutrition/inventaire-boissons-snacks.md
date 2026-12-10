# Six recettes supplémentaires — Boissons et snacks

Les six recettes portent le catalogue à 30 sans supprimer ni modifier les 24 précédentes. Toutes les quantités sont pour une portion ; les grammes décrivent le plat entier. Les boissons sont un filtre de bibliothèque (`DRINK`), enregistré sous `SNACK` dans le journal ; les quatre catégories serveur existantes restent inchangées. Aucun nouveau système de catégories en base n’est créé.

Les volumes sont indicatifs : le café infusé est pesé à 100 g (environ 100 ml) et l’eau à 300 g (environ 300 ml). Aucune densité exacte arbitraire n’est utilisée. Le café utilise 50 g de glaçons, dont la fonte n’ajoute pas de calories. Le wrap utilise du poulet déjà cuit et les œufs sont déjà durs : les temps de préparation n’incluent pas leur cuisson préalable.

**Eau citron-concombre :** la version chiffrée prévoit la consommation des morceaux de citron et concombre. Les quantités complètes de fruits et légumes ne décrivent pas une infusion dont les morceaux sont jetés. Les apports diffusés d’une infusion seule ne sont pas quantifiés et ne sont pas présentés comme nuls. Cette précision apparaît dans la fiche et dans le formulaire avant enregistrement.

## Valeurs par portion

Valeurs calculées à partir des références USDA SR28 vérifiées, avant arrondi d’affichage. Il ne s’agit pas de recommandations ni de mesures sur une photographie.

| Recette | kcal | Protéines (g) | Glucides (g) | Lipides (g) |
| --- | ---: | ---: | ---: | ---: |
| Smoothie à la fraise | 215,75 | 10,0675 | 24,515 | 9,4175 |
| Café glacé au lait | 92,5 | 4,845 | 7,17 | 4,925 |
| Eau citron-concombre | 16,2 | 0,655 | 4,611 | 0,145 |
| Tartines banane et beurre de cacahuète | 410,2 | 15,492 | 61,47 | 13,402 |
| Wrap protéiné au poulet | 387,6 | 38,77 | 33,081 | 10,576 |
| Œufs durs et avocat | 315,0 | 14,58 | 9,65 | 25,27 |

## Catalogue et migration

Références déjà réutilisées : fraise 9316, lait 1211, yaourt 1116, concombre 11205, pain complet 18075, banane 9040, beurre de cacahuète 16398, poulet rôti 5064, tomate 11529, œuf dur 1129 et avocat 9037.

Nouvelles références : café infusé 14209, eau potable 14411, citron sans peau 9150, tortilla complète 28295. Sources : archive officielle USDA SR28, fichiers `FOOD_DES.txt` et `NUT_DATA.txt`, nutriments 208, 203, 205, 204. [Téléchargement officiel](https://fdc.nal.usda.gov/download-datasets/). SHA-256 de l’archive : `8308fd1d224ef1e5331093748007180da01a7ac713cbac6a1f5bc2a03e1ee70a`.

Le script `database/migrations/seed_food_catalog_drinks_snacks.sql` est additif et réexécutable (`ON CONFLICT (id) DO NOTHING`). Il a été appliqué uniquement à `health_test` sur le port 55433. Après autorisation, dans pgAdmin sur la base habituelle déjà préparée : ouvrir ce script avec le propriétaire du schéma, exécuter le fichier complet, puis redémarrer le backend à jour. Les cinq scripts de socle et extensions précédents doivent déjà être présents. Aucune migration structurelle supplémentaire n’est nécessaire.

Le vérificateur `database/tests/verify_usda_catalog.py` contrôle maintenant 54 références USDA et 216 valeurs, plus la référence interne de fromage blanc explicitement inconnue.

## Smoothie à la fraise

- Identifiant stable : `smoothie-fraise`
- Catégorie : Boissons (`DRINK`), journal `SNACK`.
- Portions : 1 ; durée : 5 min.
- Photo : `smoothie-fraise.webp` — WebP 800 × 600, moins de 150 Ko.
- Brief : Smoothie rose à la fraise, au lait et au yaourt nature dans un grand verre ; sans sucre, crème, graines ni garniture supplémentaire.

| Ingrédient définitif | Quantité comestible | Référence USDA SR28 |
| --- | ---: | --- |
| Fraises équeutées, crues | 150 g | NDB 09316 |
| Lait entier 3,25 % | 150 g | NDB 01211 |
| Yaourt nature au lait entier | 125 g | NDB 01116 |

1. Lavez et équeutez les fraises, puis pesez 150 g de pulpe.
2. Mixez les fraises, le lait et le yaourt nature jusqu’à obtenir une boisson homogène.
3. Versez dans un grand verre et consommez rapidement, sans sucre ajouté.

## Café glacé au lait

- Identifiant stable : `cafe-glace`
- Catégorie : Boissons (`DRINK`), journal `SNACK`.
- Portions : 1 ; durée : 5 min.
- Photo : `cafe-glace.webp` — WebP 800 × 600, moins de 150 Ko.
- Brief : Café glacé au lait dans un verre, café brun et lait en mélange ou en couches, avec glaçons ; sans sucre, crème ni sirop.

| Ingrédient définitif | Quantité comestible | Référence USDA SR28 |
| --- | ---: | --- |
| Café filtre infusé non sucré, liquide pesé | 100 g | NDB 14209 |
| Lait entier 3,25 % | 150 g | NDB 01211 |
| Eau potable (glaçons pour le café) | 50 g | NDB 14411 |

1. Préparez un café filtre non sucré et laissez-le refroidir ; pesez 100 g de café liquide.
2. Placez 50 g de glaçons d’eau potable dans un verre.
3. Versez le café refroidi puis les 150 g de lait. Mélangez et servez sans sucre ajouté.

Le café est pesé : 100 g de café infusé (environ 100 ml), pas 100 g de café moulu. Les 50 g d’eau correspondent aux glaçons ; leur fonte ne change pas les calories. Le refroidissement du café est à anticiper.

## Eau citron-concombre

- Identifiant stable : `eau-citron-concombre`
- Catégorie : Boissons (`DRINK`), journal `SNACK`.
- Portions : 1 ; durée : 5 min.
- Photo : `eau-citron-concombre.webp` — WebP 800 × 600, moins de 150 Ko.
- Brief : Grand verre d’eau avec petits morceaux de citron sans peau et concombre, destinés à être consommés ; sans menthe, sucre ou autre fruit.

| Ingrédient définitif | Quantité comestible | Référence USDA SR28 |
| --- | ---: | --- |
| Eau potable (glaçons pour le café) | 300 g | NDB 14411 |
| Citron sans peau ni pépins, pulpe consommée | 30 g | NDB 09150 |
| Concombre avec peau, cru, consommé | 50 g | NDB 11205 |

1. Pesez 300 g d’eau potable, soit environ 300 ml. Lavez le concombre et pelez le citron.
2. Coupez 30 g de pulpe de citron sans pépins et 50 g de concombre en petits morceaux, puis ajoutez-les à l’eau.
3. Servez dans un grand verre. Cette version chiffrée prévoit de boire l’eau et de consommer tous les morceaux de citron et de concombre.

Calcul valable uniquement si les 30 g de citron et 50 g de concombre sont consommés. S’ils servent seulement à infuser puis sont jetés, leurs valeurs complètes ne doivent pas être comptées : les apports diffusés dans l’eau ne sont pas quantifiés ici. Une infusion seule ne doit pas être assimilée à cette portion ni à zéro calorie.

## Tartines banane et beurre de cacahuète

- Identifiant stable : `tartines-banane`
- Catégorie : Snacks / collations (`SNACK`), journal `SNACK`.
- Portions : 1 ; durée : 5 min.
- Photo : `tartines-banane.webp` — WebP 800 × 600, moins de 150 Ko.
- Brief : Tartines de pain complet avec beurre de cacahuète et rondelles de banane ; sans miel, chocolat, graines ni noix ajoutées.

| Ingrédient définitif | Quantité comestible | Référence USDA SR28 |
| --- | ---: | --- |
| Pain complet du commerce | 80 g | NDB 18075 |
| Banane épluchée, pulpe crue | 100 g | NDB 09040 |
| Beurre de cacahuète lisse sans sel | 20 g | NDB 16398 |

1. Pesez 80 g de pain complet et faites-le légèrement griller si souhaité.
2. Étalez 20 g de beurre de cacahuète lisse sans sel sur le pain.
3. Ajoutez les rondelles de 100 g de banane épluchée, puis servez sans autre garniture.

## Wrap protéiné au poulet

- Identifiant stable : `wrap-poulet`
- Catégorie : Déjeuner (`LUNCH`), journal `LUNCH`.
- Portions : 1 ; durée : 15 min.
- Photo : `wrap-poulet.webp` — WebP 800 × 600, moins de 150 Ko.
- Brief : Wrap de tortilla complète coupé en deux avec poulet cuit, tomate, concombre et yaourt nature visibles ; sans laitue, sauce ou épices ajoutées.

| Ingrédient définitif | Quantité comestible | Référence USDA SR28 |
| --- | ---: | --- |
| Tortilla complète prête à réchauffer | 60 g | NDB 28295 |
| Blanc de poulet rôti sans peau, pesé cuit | 100 g | NDB 05064 |
| Tomate crue | 60 g | NDB 11529 |
| Concombre avec peau, cru, consommé | 50 g | NDB 11205 |
| Yaourt nature au lait entier | 30 g | NDB 01116 |

1. Utilisez 100 g de blanc de poulet déjà cuit sans peau et coupez-le en morceaux. Lavez et coupez la tomate et le concombre.
2. Réchauffez une tortilla complète de 60 g selon les indications du paquet et étalez les 30 g de yaourt nature.
3. Garnissez avec le poulet, les 60 g de tomate et les 50 g de concombre, puis repliez et roulez le wrap.

Les 100 g de poulet sont pesés après cuisson et correspondent à la référence de blanc rôti. Le temps de 15 minutes suppose le poulet déjà cuit. La tortilla utilise une référence USDA complète prête à réchauffer, pas une farine crue.

## Œufs durs et avocat

- Identifiant stable : `oeufs-avocat`
- Catégorie : Snacks / collations (`SNACK`), journal `SNACK`.
- Portions : 1 ; durée : 10 min.
- Photo : `oeufs-avocat.webp` — WebP 800 × 600, moins de 150 Ko.
- Brief : Œufs durs coupés en deux avec lamelles d’avocat sur une assiette ; sans pain, sel visible, poivre, citron ni herbes.

| Ingrédient définitif | Quantité comestible | Référence USDA SR28 |
| --- | ---: | --- |
| Œuf dur, pesé sans coquille | 100 g | NDB 01129 |
| Avocat, chair crue sans peau ni noyau | 100 g | NDB 09037 |

1. Utilisez 100 g d’œufs déjà cuits durs et écalés, puis coupez-les en deux.
2. Prélevez et pesez 100 g de chair d’avocat, sans peau ni noyau. Coupez-la en lamelles.
3. Disposez les œufs et l’avocat sur une assiette et servez immédiatement, sans sauce ni garniture.

Les œufs sont pesés durs, sans coquille. Les 10 minutes concernent l’assemblage avec des œufs déjà cuits ; si vous partez d’œufs crus, prévoyez en plus leur cuisson et leur refroidissement.
