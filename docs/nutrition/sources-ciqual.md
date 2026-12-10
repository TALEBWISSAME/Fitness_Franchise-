# Fromage blanc — référence Ciqual vérifiée

Source primaire : **Anses, Table Ciqual 2020**, [jeu publié par l’Anses](https://doi.org/10.5281/zenodo.4770600), [archive XML](https://zenodo.org/records/4770600/files/XML_2020_07_07.zip?download=1), Licence Ouverte. Consulté le 7 décembre 2026.

La recette `fromage-blanc-fruits` utilise désormais explicitement **Fromage blanc nature, 3% MG environ**, aliment Ciqual **19646**, identifiant interne du catalogue **2000001**. Ce n’est pas un identifiant USDA. Aucune substitution par du cottage cheese, du yaourt ou une référence à 0 %.

| Valeur pour 100 g comestibles | Valeur | Code constituant Ciqual |
| --- | ---: | --- |
| Énergie, règlement UE 1169/2011 | 76,9 kcal | 328 |
| Protéines, N × facteur Jones | 8,03 g | 25000 |
| Glucides | 3,46 g | 31000 |
| Lipides | 3,26 g | 40000 |

La table fournit aussi les protéines brutes N × 6,25 (code 25003, 7,86 g) : elles ne sont pas confondues avec la valeur Jones retenue. L’énergie n’est pas reconstruite à partir de chiffres arrondis. Les autres références USDA existantes ne sont pas modifiées. Les glucides USDA « par différence » comprennent les fibres ; les glucides Ciqual suivent leur propre définition. Cette différence méthodologique demeure explicitement documentée, sans conversion inventée.

Vérification réalisée directement dans `alim_2020_07_07.xml` et `compo_2020_07_07.xml`. SHA256 de l’archive : `e6374c1cd241da825503c7d4f797d36e6c0f0cd4faa5e4db6f1f175a9d7b85da`.

```powershell
python database/tests/verify_ciqual_fromage.py --archive .tmp/nutrition-premium/ciqual-2020.zip
```

Le script lit l’archive en Windows-1252 et les blocs individuels, car le XML publié contient des signes `<` non échappés dans certaines lignes étrangères à cet aliment. Il ne corrige ni n’invente aucune valeur. Résultat : **4 valeurs vérifiées**. Les 54 références USDA et leurs 216 valeurs restent vérifiées par `verify_usda_catalog.py`.

Migration additive : `database/migrations/seed_food_catalog_ciqual.sql`, après `seed_food_catalog_recipes.sql`. Testée deux fois sur `localhost:55433/health_test` : une insertion, puis zéro insertion. Aucun doublon, aucune modification de repas ni de référence existante.

L’ancien aliment générique **1000001** reste présent avec ses valeurs inconnues : sa matière grasse n’est pas connue. Les instantanés historiques restent inchangés. Pour un nouveau repas, sélectionner la référence explicite 3 %. Les anciens repas continuent de présenter leurs valeurs historiques, même inconnues.

La recette conserve ses quantités : 250 g de ce fromage blanc, 150 g de fraises et 100 g de banane, pour deux portions. Ses valeurs sont calculées dynamiquement à partir des trois références, jamais figées dans le frontend.
