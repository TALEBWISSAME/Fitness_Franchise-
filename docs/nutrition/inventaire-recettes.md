# Inventaire définitif des 30 recettes

Les quantités sont celles du plat entier. Les valeurs nutritionnelles sont résolues depuis PostgreSQL et ne sont pas inventées dans ce document. Références et contrôle : [sources-aliments.md](sources-aliments.md).

Photographies attendues : `frontend/public/images/recipes/`, WebP 800 × 600, cible moins de 150 Ko. Aucun ingrédient ni garniture absent de la liste ne doit figurer sur la photographie. Les fichiers actuels ne sont pas supprimés. Les 30 fichiers sont associés automatiquement depuis `RECIPES[].photoFile` dans `RecipePhoto.jsx`. Voir [photos-30.md](photos-30.md) pour les vérifications, la sauvegarde et les neuf réserves éditoriales. Les images et ingrédients n’ont pas été modifiés lors de la clôture.

Les poids historiques à l’unité sont désormais explicites : une courgette 200 g, une tomate 120 g, un œuf sans coquille 50 g, un demi-concombre 150 g et une banane épluchée 120 g. Le lait est pesé en grammes. Les aliments crus et cuits restent des références distinctes.

## Liste des photographies à préparer

| Identifiant stable | Recette | Photo WebP attendue |
| --- | --- | --- |
| poulet-riz-courgette | Poulet, riz et courgette | `poulet-riz-courgette.webp` |
| poulet-tomate | Poulet et riz aux légumes | `poulet-tomate.webp` |
| riz-courgette | Riz à la courgette | `riz-courgette.webp` |
| omelette | Omelette à la courgette | `omelette.webp` |
| salade | Salade de pois chiches | `salade.webp` |
| pates-tomate | Pâtes à la tomate et au fromage | `pates-tomate.webp` |
| porridge | Porridge à la banane | `porridge.webp` |
| pates-courgette | Pâtes à la courgette | `pates-courgette.webp` |
| salade-riz | Salade de riz et pois chiches | `salade-riz.webp` |
| omelette-tomate | Omelette tomate et fromage | `omelette-tomate.webp` |
| bol-avoine | Bol avoine, lait et banane | `bol-avoine.webp` |
| poulet-pates | Poulet et pâtes à la tomate | `poulet-pates.webp` |
| pois-chiches-courgette | Pois chiches aux courgettes | `pois-chiches-courgette.webp` |
| pancakes-avoine | Pancakes à l’avoine | `pancakes-avoine.webp` |
| tartines-avocat | Tartines à l’avocat | `tartines-avocat.webp` |
| smoothie-bowl | Smoothie bowl | `smoothie-bowl.webp` |
| yaourt-granola | Yaourt et granola | `yaourt-granola.webp` |
| salade-quinoa | Salade de quinoa | `salade-quinoa.webp` |
| saumon-legumes | Saumon aux légumes | `saumon-legumes.webp` |
| soupe-lentilles | Soupe de lentilles | `soupe-lentilles.webp` |
| energy-balls | Energy balls | `energy-balls.webp` |
| smoothie-banane | Smoothie banane | `smoothie-banane.webp` |
| fromage-blanc-fruits | Fromage blanc aux fruits | `fromage-blanc-fruits.webp` |
| barre-avoine | Barre d’avoine | `barre-avoine.webp` |

| smoothie-fraise | Smoothie à la fraise | `smoothie-fraise.webp` |
| cafe-glace | Café glacé au lait | `cafe-glace.webp` |
| eau-citron-concombre | Eau citron-concombre | `eau-citron-concombre.webp` |
| tartines-banane | Tartines banane et beurre de cacahuète | `tartines-banane.webp` |
| wrap-poulet | Wrap protéiné au poulet | `wrap-poulet.webp` |
| oeufs-avocat | Œufs durs et avocat | `oeufs-avocat.webp` |

## Poulet, riz et courgette

- Identifiant stable : `poulet-riz-courgette`
- Catégorie : Déjeuner (`LUNCH`)
- Portions : 2 ; préparation et cuisson : 35 min.
- Photo attendue : `poulet-riz-courgette.webp`
- Brief : Poulet découpé, riz blanc et morceaux de courgette, sans sauce ni garniture ajoutée.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Blanc de poulet sans peau, cru | 250 g | USDA SR28 NDB 05062 |
| Riz blanc long grain non enrichi, cru | 140 g | USDA SR28 NDB 20444 |
| Courgette avec peau, crue | 200 g | USDA SR28 NDB 11477 |

1. Faites cuire le riz dans l’eau puis égouttez-le.
2. Coupez le poulet et la courgette en morceaux.
3. Faites cuire le poulet à cœur dans une poêle antiadhésive, puis ajoutez la courgette et poursuivez la cuisson jusqu’à ce qu’elle soit tendre.
4. Servez avec le riz.

## Poulet et riz aux légumes

- Identifiant stable : `poulet-tomate`
- Catégorie : Déjeuner (`LUNCH`)
- Portions : 2 ; préparation et cuisson : 35 min.
- Photo attendue : `poulet-tomate.webp`
- Brief : Poulet découpé avec riz blanc, courgette et tomate, sans autres ingrédients.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Blanc de poulet sans peau, cru | 250 g | USDA SR28 NDB 05062 |
| Riz blanc long grain non enrichi, cru | 140 g | USDA SR28 NDB 20444 |
| Courgette avec peau, crue | 200 g | USDA SR28 NDB 11477 |
| Tomate rouge mûre, crue | 240 g | USDA SR28 NDB 11529 |

1. Faites cuire le riz dans l’eau.
2. Coupez le poulet, la courgette et les tomates.
3. Faites cuire le poulet à cœur dans une poêle antiadhésive. Ajoutez les légumes et laissez mijoter jusqu’à ce qu’ils soient tendres.
4. Servez les légumes et le poulet avec le riz.

## Riz à la courgette

- Identifiant stable : `riz-courgette`
- Catégorie : Dîner (`DINNER`)
- Portions : 2 ; préparation et cuisson : 30 min.
- Photo attendue : `riz-courgette.webp`
- Brief : Riz blanc et morceaux de courgette, sans avocat ni autre légume.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Riz blanc long grain non enrichi, cru | 140 g | USDA SR28 NDB 20444 |
| Courgette avec peau, crue | 400 g | USDA SR28 NDB 11477 |

1. Faites cuire le riz dans l’eau.
2. Coupez les courgettes et faites-les cuire à la vapeur jusqu’à ce qu’elles soient tendres.
3. Égouttez le riz et mélangez-le aux courgettes.

## Omelette à la courgette

- Identifiant stable : `omelette`
- Catégorie : Petit-déjeuner (`BREAKFAST`)
- Portions : 2 ; préparation et cuisson : 20 min.
- Photo attendue : `omelette.webp`
- Brief : Omelette cuite avec morceaux de courgette, sans pain.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Œuf entier frais sans coquille, cru | 200 g | USDA SR28 NDB 01123 |
| Courgette avec peau, crue | 200 g | USDA SR28 NDB 11477 |

1. Coupez la courgette et faites-la cuire dans une poêle antiadhésive.
2. Battez les œufs, versez-les sur la courgette.
3. Laissez cuire jusqu’à ce que les œufs soient pris, puis servez.

## Salade de pois chiches

- Identifiant stable : `salade`
- Catégorie : Déjeuner (`LUNCH`)
- Portions : 2 ; préparation et cuisson : 15 min.
- Photo attendue : `salade.webp`
- Brief : Pois chiches, tomate et concombre en salade, sans avocat ni autre garniture.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Pois chiches bouillis sans sel, cuits et égouttés | 250 g | USDA SR28 NDB 16057 |
| Tomate rouge mûre, crue | 240 g | USDA SR28 NDB 11529 |
| Concombre avec peau, cru | 150 g | USDA SR28 NDB 11205 |

1. Rincez et égouttez les pois chiches cuits.
2. Lavez et découpez les tomates et le concombre.
3. Mélangez le tout et servez.

## Pâtes à la tomate et au fromage

- Identifiant stable : `pates-tomate`
- Catégorie : Dîner (`DINNER`)
- Portions : 2 ; préparation et cuisson : 30 min.
- Photo attendue : `pates-tomate.webp`
- Brief : Pâtes à la tomate parsemées de cheddar, sans pesto.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Pâtes sèches non enrichies, crues | 160 g | USDA SR28 NDB 20420 |
| Tomate rouge mûre, crue | 360 g | USDA SR28 NDB 11529 |
| Cheddar | 40 g | USDA SR28 NDB 01009 |

1. Faites cuire les pâtes dans l’eau.
2. Coupez les tomates et faites-les mijoter dans une casserole avec un peu d’eau.
3. Égouttez les pâtes, mélangez avec les tomates et ajoutez le fromage râpé.

## Porridge à la banane

- Identifiant stable : `porridge`
- Catégorie : Petit-déjeuner (`BREAKFAST`)
- Portions : 2 ; préparation et cuisson : 15 min.
- Photo attendue : `porridge.webp`
- Brief : Porridge d’avoine au lait avec rondelles de banane uniquement.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Flocons d’avoine non enrichis, secs | 80 g | USDA SR28 NDB 08120 |
| Lait entier à 3,25 % de matières grasses | 300 g | USDA SR28 NDB 01211 |
| Banane, pulpe crue | 120 g | USDA SR28 NDB 09040 |

1. Chauffez doucement le lait et les flocons d’avoine en remuant jusqu’à épaississement.
2. Coupez la banane en rondelles.
3. Répartissez le porridge dans deux bols et ajoutez la banane.

## Pâtes à la courgette

- Identifiant stable : `pates-courgette`
- Catégorie : Dîner (`DINNER`)
- Portions : 2 ; préparation et cuisson : 30 min.
- Photo attendue : `pates-courgette.webp`
- Brief : Pâtes et morceaux de courgette avec cheddar râpé, sans pesto.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Pâtes sèches non enrichies, crues | 160 g | USDA SR28 NDB 20420 |
| Courgette avec peau, crue | 400 g | USDA SR28 NDB 11477 |
| Cheddar | 30 g | USDA SR28 NDB 01009 |

1. Faites cuire les pâtes dans l’eau.
2. Coupez les courgettes et faites-les cuire à la vapeur.
3. Mélangez les pâtes égouttées, les courgettes et le fromage.

## Salade de riz et pois chiches

- Identifiant stable : `salade-riz`
- Catégorie : Déjeuner (`LUNCH`)
- Portions : 2 ; préparation et cuisson : 30 min.
- Photo attendue : `salade-riz.webp`
- Brief : Riz blanc refroidi, pois chiches, tomate et concombre en salade.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Riz blanc long grain non enrichi, cru | 120 g | USDA SR28 NDB 20444 |
| Pois chiches bouillis sans sel, cuits et égouttés | 200 g | USDA SR28 NDB 16057 |
| Tomate rouge mûre, crue | 240 g | USDA SR28 NDB 11529 |
| Concombre avec peau, cru | 150 g | USDA SR28 NDB 11205 |

1. Faites cuire le riz, puis refroidissez-le rapidement.
2. Rincez les pois chiches cuits et coupez les légumes.
3. Mélangez les ingrédients et servez ; conservez au frais si le repas est différé.

## Omelette tomate et fromage

- Identifiant stable : `omelette-tomate`
- Catégorie : Dîner (`DINNER`)
- Portions : 2 ; préparation et cuisson : 20 min.
- Photo attendue : `omelette-tomate.webp`
- Brief : Omelette cuite à la tomate et au cheddar, sans pain.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Œuf entier frais sans coquille, cru | 200 g | USDA SR28 NDB 01123 |
| Tomate rouge mûre, crue | 240 g | USDA SR28 NDB 11529 |
| Cheddar | 30 g | USDA SR28 NDB 01009 |

1. Coupez les tomates et chauffez-les dans une poêle antiadhésive.
2. Battez les œufs puis versez-les sur les tomates.
3. Ajoutez le fromage et poursuivez la cuisson jusqu’à ce que les œufs soient pris.

## Bol avoine, lait et banane

- Identifiant stable : `bol-avoine`
- Catégorie : Petit-déjeuner (`BREAKFAST`)
- Portions : 1 ; préparation et cuisson : 10 min.
- Photo attendue : `bol-avoine.webp`
- Brief : Bol de flocons d’avoine hydratés au lait et de rondelles de banane.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Flocons d’avoine non enrichis, secs | 40 g | USDA SR28 NDB 08120 |
| Lait entier à 3,25 % de matières grasses | 150 g | USDA SR28 NDB 01211 |
| Banane, pulpe crue | 120 g | USDA SR28 NDB 09040 |

1. Versez les flocons d’avoine et le lait dans un bol.
2. Laissez les flocons s’hydrater quelques minutes.
3. Coupez la banane et ajoutez-la juste avant de servir.

## Poulet et pâtes à la tomate

- Identifiant stable : `poulet-pates`
- Catégorie : Déjeuner (`LUNCH`)
- Portions : 2 ; préparation et cuisson : 30 min.
- Photo attendue : `poulet-pates.webp`
- Brief : Pâtes à la tomate avec morceaux de poulet, sans riz.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Blanc de poulet sans peau, cru | 250 g | USDA SR28 NDB 05062 |
| Pâtes sèches non enrichies, crues | 160 g | USDA SR28 NDB 20420 |
| Tomate rouge mûre, crue | 360 g | USDA SR28 NDB 11529 |

1. Faites cuire les pâtes dans l’eau.
2. Coupez le poulet et les tomates, puis faites cuire le poulet à cœur dans une poêle antiadhésive.
3. Ajoutez les tomates, laissez mijoter et servez avec les pâtes égouttées.

## Pois chiches aux courgettes

- Identifiant stable : `pois-chiches-courgette`
- Catégorie : Dîner (`DINNER`)
- Portions : 2 ; préparation et cuisson : 30 min.
- Photo attendue : `pois-chiches-courgette.webp`
- Brief : Plat chaud de pois chiches, courgettes et tomates, sans autres légumes.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Pois chiches bouillis sans sel, cuits et égouttés | 300 g | USDA SR28 NDB 16057 |
| Courgette avec peau, crue | 400 g | USDA SR28 NDB 11477 |
| Tomate rouge mûre, crue | 240 g | USDA SR28 NDB 11529 |

1. Lavez et coupez les légumes.
2. Faites cuire les légumes dans une casserole avec un peu d’eau.
3. Ajoutez les pois chiches déjà cuits et réchauffez le tout avant de servir.

## Pancakes à l’avoine

- Identifiant stable : `pancakes-avoine`
- Catégorie : Petit-déjeuner (`BREAKFAST`)
- Portions : 2 ; préparation et cuisson : 20 min.
- Photo attendue : `pancakes-avoine.webp`
- Brief : Petits pancakes dorés empilés, quelques rondelles de banane, sans sirop ni garniture supplémentaire.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Flocons d’avoine non enrichis, secs | 80 g | USDA SR28 NDB 08120 |
| Banane, pulpe crue | 120 g | USDA SR28 NDB 09040 |
| Œuf entier frais sans coquille, cru | 100 g | USDA SR28 NDB 01123 |
| Lait entier à 3,25 % de matières grasses | 100 g | USDA SR28 NDB 01211 |

1. Mixez les flocons d’avoine, la banane, les œufs et le lait pour obtenir une pâte.
2. Chauffez une poêle antiadhésive et versez de petites louches de pâte.
3. Faites cuire les deux faces jusqu’à ce que le centre soit pris, puis répartissez en deux portions.

## Tartines à l’avocat

- Identifiant stable : `tartines-avocat`
- Catégorie : Petit-déjeuner (`BREAKFAST`)
- Portions : 2 ; préparation et cuisson : 10 min.
- Photo attendue : `tartines-avocat.webp`
- Brief : Deux tartines de pain complet couvertes d’avocat écrasé et de dés de tomate, sans œuf.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Pain complet commercial | 80 g | USDA SR28 NDB 18075 |
| Avocat, chair crue | 100 g | USDA SR28 NDB 09037 |
| Tomate rouge mûre, crue | 120 g | USDA SR28 NDB 11529 |

1. Faites légèrement griller le pain complet.
2. Écrasez la chair de l’avocat et coupez la tomate en petits morceaux.
3. Répartissez l’avocat et la tomate sur les tartines, puis servez immédiatement.

## Smoothie bowl

- Identifiant stable : `smoothie-bowl`
- Catégorie : Petit-déjeuner (`BREAKFAST`)
- Portions : 1 ; préparation et cuisson : 10 min.
- Photo attendue : `smoothie-bowl.webp`
- Brief : Bol rose de fraise et banane, fine garniture de flocons d’avoine, sans graines ni fruits ajoutés.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Banane, pulpe crue | 120 g | USDA SR28 NDB 09040 |
| Fraise crue, sans pédoncule | 150 g | USDA SR28 NDB 09316 |
| Yaourt nature au lait entier | 125 g | USDA SR28 NDB 01116 |
| Flocons d’avoine non enrichis, secs | 20 g | USDA SR28 NDB 08120 |

1. Lavez et équeutez les fraises, puis coupez la banane.
2. Mixez les fruits avec le yaourt pour une préparation épaisse.
3. Versez dans un bol et répartissez les flocons d’avoine dessus.

## Yaourt et granola

- Identifiant stable : `yaourt-granola`
- Catégorie : Petit-déjeuner (`BREAKFAST`)
- Portions : 2 ; préparation et cuisson : 20 min.
- Photo attendue : `yaourt-granola.webp`
- Brief : Deux bols de yaourt nature avec granola d’avoine et amandes, sans fruits.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Yaourt nature au lait entier | 250 g | USDA SR28 NDB 01116 |
| Flocons d’avoine non enrichis, secs | 50 g | USDA SR28 NDB 08120 |
| Amandes | 20 g | USDA SR28 NDB 12061 |
| Miel | 10 g | USDA SR28 NDB 19296 |

1. Mélangez les flocons d’avoine et les amandes concassées avec le miel.
2. Faites dorer au four à 160 °C en surveillant et laissez refroidir.
3. Répartissez le yaourt dans deux bols et ajoutez le granola juste avant de servir.

## Salade de quinoa

- Identifiant stable : `salade-quinoa`
- Catégorie : Déjeuner (`LUNCH`)
- Portions : 2 ; préparation et cuisson : 25 min.
- Photo attendue : `salade-quinoa.webp`
- Brief : Salade de quinoa avec pois chiches, tomate et concombre, sans fromage ni avocat.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Quinoa cru | 120 g | USDA SR28 NDB 20035 |
| Pois chiches bouillis sans sel, cuits et égouttés | 150 g | USDA SR28 NDB 16057 |
| Tomate rouge mûre, crue | 240 g | USDA SR28 NDB 11529 |
| Concombre avec peau, cru | 150 g | USDA SR28 NDB 11205 |
| Huile d’olive | 10 g | USDA SR28 NDB 04053 |

1. Rincez le quinoa puis faites-le cuire dans l’eau selon les indications du paquet ; égouttez et laissez refroidir.
2. Rincez les pois chiches cuits et coupez les tomates et le concombre.
3. Mélangez le quinoa, les légumes et les pois chiches avec l’huile d’olive, puis répartissez en deux portions.

## Saumon aux légumes

- Identifiant stable : `saumon-legumes`
- Catégorie : Dîner (`DINNER`)
- Portions : 2 ; préparation et cuisson : 30 min.
- Photo attendue : `saumon-legumes.webp`
- Brief : Filet de saumon cuit avec brocoli et carottes, sans riz ni citron ajouté.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Saumon atlantique sauvage, cru | 250 g | USDA SR28 NDB 15076 |
| Brocoli cru | 300 g | USDA SR28 NDB 11090 |
| Carotte crue | 200 g | USDA SR28 NDB 11124 |
| Huile d’olive | 10 g | USDA SR28 NDB 04053 |

1. Préchauffez le four à 180 °C et coupez les carottes et les brocolis.
2. Disposez les légumes et le saumon dans un plat et répartissez l’huile d’olive.
3. Faites cuire jusqu’à ce que le saumon soit cuit à cœur et les légumes tendres, puis répartissez en deux portions.

## Soupe de lentilles

- Identifiant stable : `soupe-lentilles`
- Catégorie : Dîner (`DINNER`)
- Portions : 2 ; préparation et cuisson : 35 min.
- Photo attendue : `soupe-lentilles.webp`
- Brief : Soupe épaisse de lentilles avec petits morceaux de carotte et d’oignon, sans crème ni pain.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Lentilles sèches, crues | 120 g | USDA SR28 NDB 16069 |
| Carotte crue | 150 g | USDA SR28 NDB 11124 |
| Oignon cru | 100 g | USDA SR28 NDB 11282 |
| Huile d’olive | 10 g | USDA SR28 NDB 04053 |

1. Rincez les lentilles sèches, épluchez et coupez les légumes.
2. Faites revenir doucement l’oignon avec l’huile puis ajoutez la carotte, les lentilles et 600 ml d’eau.
3. Laissez mijoter jusqu’à ce que les lentilles soient tendres ; ajoutez de l’eau si nécessaire et servez.

## Energy balls

- Identifiant stable : `energy-balls`
- Catégorie : Collation (`SNACK`)
- Portions : 6 ; préparation et cuisson : 15 min.
- Photo attendue : `energy-balls.webp`
- Brief : Six petites boules d’avoine, dattes et beurre de cacahuète, sans chocolat ni noix de coco.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Flocons d’avoine non enrichis, secs | 60 g | USDA SR28 NDB 08120 |
| Dattes Deglet Noor dénoyautées | 100 g | USDA SR28 NDB 09087 |
| Beurre de cacahuète lisse sans sel | 30 g | USDA SR28 NDB 16398 |

1. Dénoyautez les dattes si nécessaire et mixez-les avec les flocons d’avoine.
2. Ajoutez le beurre de cacahuète et mélangez pour former une pâte.
3. Formez six boules de même taille et réservez au frais avant de servir.

## Smoothie banane

- Identifiant stable : `smoothie-banane`
- Catégorie : Collation (`SNACK`)
- Portions : 1 ; préparation et cuisson : 5 min.
- Photo attendue : `smoothie-banane.webp`
- Brief : Grand verre de smoothie beige à la banane et au lait, sans crème ni chocolat.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Banane, pulpe crue | 120 g | USDA SR28 NDB 09040 |
| Lait entier à 3,25 % de matières grasses | 200 g | USDA SR28 NDB 01211 |
| Flocons d’avoine non enrichis, secs | 20 g | USDA SR28 NDB 08120 |

1. Coupez la banane en morceaux.
2. Mixez la banane avec le lait et les flocons d’avoine.
3. Versez dans un verre et consommez rapidement, sans ajouter de sucre.

## Fromage blanc aux fruits

- Identifiant stable : `fromage-blanc-fruits`
- Catégorie : Collation (`SNACK`)
- Portions : 2 ; préparation et cuisson : 10 min.
- Photo attendue : `fromage-blanc-fruits.webp`
- Brief : Deux bols de fromage blanc avec fraises et banane uniquement, sans granola.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Fromage blanc nature, 3% MG environ | 250 g | Catalogue 2000001 · Anses Ciqual 2020, aliment 19646 · voir sources-ciqual.md |
| Fraise crue, sans pédoncule | 150 g | USDA SR28 NDB 09316 |
| Banane, pulpe crue | 100 g | USDA SR28 NDB 09040 |

1. Lavez et équeutez les fraises, puis épluchez la banane.
2. Coupez les fruits en morceaux.
3. Répartissez le fromage blanc dans deux bols et ajoutez les fruits juste avant de servir.

## Barre d’avoine

- Identifiant stable : `barre-avoine`
- Catégorie : Collation (`SNACK`)
- Portions : 4 ; préparation et cuisson : 30 min.
- Photo attendue : `barre-avoine.webp`
- Brief : Quatre barres d’avoine dorées avec morceaux d’amande, sans chocolat ni fruits secs ajoutés.

| Ingrédient | Poids pour le plat | Référence |
| --- | ---: | --- |
| Flocons d’avoine non enrichis, secs | 100 g | USDA SR28 NDB 08120 |
| Banane, pulpe crue | 120 g | USDA SR28 NDB 09040 |
| Miel | 20 g | USDA SR28 NDB 19296 |
| Amandes | 20 g | USDA SR28 NDB 12061 |

1. Écrasez la banane et mélangez-la aux flocons d’avoine, au miel et aux amandes concassées.
2. Tassez dans un petit moule tapissé et faites cuire à 170 °C pendant environ 20 minutes en surveillant.
3. Laissez refroidir complètement puis découpez quatre barres de même taille.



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
