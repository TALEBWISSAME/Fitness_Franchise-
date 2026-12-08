# Références alimentaires du catalogue Nutrition

Vérification du 7 décembre 2026 à partir de l’archive officielle USDA Standard Reference 28, publiée en 2015 et proposée par FoodData Central dans ses téléchargements historiques.

- Page officielle : https://fdc.nal.usda.gov/download-datasets/
- Archive : https://www.ars.usda.gov/ARSUserFiles/80400535/DATA/SR/SR28/dnload/sr28asc.zip
- SHA-256 : `8308fd1d224ef1e5331093748007180da01a7ac713cbac6a1f5bc2a03e1ee70a`.
- Fichiers vérifiés : `FOOD_DES.txt` et `NUT_DATA.txt`, encodés ISO-8859-1.
- Nutriments : 208 (kcal), 203 (protéines), 205 (glucides par différence, fibres comprises), 204 (lipides).
- Unité : pour 100 g de partie comestible, pour l’état exact indiqué par la référence. Les valeurs sont des données de composition, pas des recommandations.

## Résultat de la vérification

Les 43 identifiants des scripts `seed_food_catalog.sql` et `seed_food_catalog_common.sql` ont été comparés sur les quatre nutriments : **172 comparaisons, aucun écart**. Le nouveau script ajoute sept références USDA vérifiées et une référence interne explicitement incomplète. Les scripts sont réexécutables et n’écrasent pas les entrées déjà présentes (`ON CONFLICT (id) DO NOTHING`).

Une mise à jour future du catalogue ne modifie pas les instantanés déjà enregistrés dans les repas. Aucune migration n’est exécutée automatiquement sur une base habituelle.

## Nouveaux aliments nécessaires aux recettes

| ID | Aliment précis | Description USDA exacte | kcal | Protéines (g) | Glucides (g) | Lipides (g) |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 18075 | Pain complet du commerce | Bread, whole-wheat, commercially prepared | 252 | 12.45 | 42.71 | 3.50 |
| 9037 | Avocat, pulpe | Avocados, raw, all commercial varieties | 160 | 2.00 | 8.53 | 14.66 |
| 12061 | Amandes | Nuts, almonds | 579 | 21.15 | 21.55 | 49.93 |
| 19296 | Miel | Honey | 304 | 0.30 | 82.40 | 0.00 |
| 4053 | Huile d’olive | Oil, olive, salad or cooking | 884 | 0.00 | 0.00 | 100.00 |
| 9087 | Dattes Deglet Noor | Dates, deglet noor | 282 | 2.45 | 75.03 | 0.39 |
| 16398 | Beurre de cacahuète lisse sans sel | Peanut butter, smooth style, without salt | 598 | 22.21 | 22.31 | 51.36 |
| 1000001 | Fromage blanc nature | Aucune équivalence exacte retenue dans SR28 | Non renseigné | Non renseigné | Non renseigné | Non renseigné |

L’ancienne référence générique `1000001` reste volontairement inconnue, car sa matière grasse n’est pas précisée. La refonte ajoute une référence distincte et vérifiée : **Fromage blanc nature, 3% MG environ**, Ciqual 19646, catalogue **2000001**. La recette aux fruits utilise cette référence explicite ; voir [sources-ciqual.md](sources-ciqual.md). Aucun historique ni autre aliment USDA n’est modifié.

Les recettes utilisent aussi des aliments déjà disponibles : avoine 8120, banane 9040, lait 1211, œuf 1123, yaourt 1116, fraise 9316, quinoa cru 20035, pois chiches cuits 16057, tomate 11529, concombre 11205, saumon cru 15076, brocoli cru 11090, carotte crue 11124, lentilles crues 16069 et oignon cru 11282.

L’eau de cuisson est indiquée dans les instructions de la soupe. Elle n’est pas ajoutée comme ingrédient nutritionnel inconnu. Les poids sont ceux du plat entier avant répartition entre portions préparées et consommées. Les quantités à l’unité des anciennes recettes restent des estimations ajustables ; le nouvel inventaire indique leur équivalent en grammes.

## Contrôle reproductible sans PostgreSQL

Télécharger l’archive officielle, puis depuis la racine du dépôt :

```powershell
python database/tests/verify_usda_catalog.py --archive chemin/vers/sr28asc.zip
```

Ce contrôle lit uniquement l’archive et les scripts SQL ; il ne se connecte à aucune base et ne modifie aucune donnée. Il contrôle les valeurs, l’existence des références et la présence de la description USDA exacte dans la source. Il refuse une archive dont l’empreinte diffère de celle documentée. La référence interne 1000001 est contrôlée séparément : quatre valeurs nulles et provenance explicitant l’absence de correspondance.
