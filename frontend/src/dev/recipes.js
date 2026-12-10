// Public recipe catalogue. Quantities describe the entire prepared dish, in edible grams.
// Nutrient values are resolved from PostgreSQL; no nutrition numbers are embedded here.
export const RECIPE_CATEGORIES = [['BREAKFAST','Petit-déjeuner'],['LUNCH','Déjeuner'],['DINNER','Dîner'],['SNACK','Collations'],['DRINK','Boissons']]
export const INGREDIENTS = [
  [
    "poulet",
    "Poulet"
  ],
  [
    "riz",
    "Riz"
  ],
  [
    "courgette",
    "Courgette"
  ],
  [
    "tomate",
    "Tomate"
  ],
  [
    "oeuf",
    "Œuf"
  ],
  [
    "pois-chiches",
    "Pois chiches"
  ],
  [
    "concombre",
    "Concombre"
  ],
  [
    "pates",
    "Pâtes"
  ],
  [
    "fromage",
    "Fromage"
  ],
  [
    "avoine",
    "Flocons d’avoine"
  ],
  [
    "lait",
    "Lait"
  ],
  [
    "banane",
    "Banane"
  ],
  [
    "pain-complet",
    "Pain complet"
  ],
  [
    "avocat",
    "Avocat"
  ],
  [
    "fraise",
    "Fraise"
  ],
  [
    "yaourt",
    "Yaourt nature"
  ],
  [
    "amande",
    "Amande"
  ],
  [
    "miel",
    "Miel"
  ],
  [
    "quinoa",
    "Quinoa"
  ],
  [
    "saumon",
    "Saumon"
  ],
  [
    "brocoli",
    "Brocoli"
  ],
  [
    "carotte",
    "Carotte"
  ],
  [
    "lentille",
    "Lentilles sèches"
  ],
  [
    "oignon",
    "Oignon"
  ],
  [
    "huile-olive",
    "Huile d’olive"
  ],
  [
    "datte",
    "Datte"
  ],
  [
    "beurre-cacahuete",
    "Beurre de cacahuète"
  ],
  [
    "fromage-blanc",
    "Fromage blanc nature, 3% MG environ"
  ],
  [
    "cafe-filtre",
    "Café filtre infusé non sucré"
  ],
  [
    "eau",
    "Eau potable / glaçons"
  ],
  [
    "citron",
    "Citron sans peau"
  ],
  [
    "tortilla-complete",
    "Tortilla complète"
  ],
  [
    "poulet-cuit",
    "Blanc de poulet rôti (cuit)"
  ],
  [
    "oeuf-dur",
    "Œuf dur sans coquille"
  ]
]
export const RECIPE_FOOD_IDS = {
  "poulet": 5062,
  "riz": 20444,
  "courgette": 11477,
  "tomate": 11529,
  "oeuf": 1123,
  "pois-chiches": 16057,
  "concombre": 11205,
  "pates": 20420,
  "fromage": 1009,
  "avoine": 8120,
  "lait": 1211,
  "banane": 9040,
  "quinoa": 20035,
  "saumon": 15076,
  "lentille": 16069,
  "yaourt": 1116,
  "oignon": 11282,
  "pain-complet": 18075,
  "avocat": 9037,
  "fraise": 9316,
  "amande": 12061,
  "miel": 19296,
  "huile-olive": 4053,
  "datte": 9087,
  "beurre-cacahuete": 16398,
  "brocoli": 11090,
  "carotte": 11124,
  "fromage-blanc": 2000001,
  "cafe-filtre": 14209,
  "eau": 14411,
  "citron": 9150,
  "tortilla-complete": 28295,
  "poulet-cuit": 5064,
  "oeuf-dur": 1129
}
export const RECIPES = [
  {
    "id": "poulet-riz-courgette",
    "name": "Poulet, riz et courgette",
    "portions": 2,
    "ingredients": [
      [
        "poulet",
        "250 g"
      ],
      [
        "riz",
        "140 g"
      ],
      [
        "courgette",
        "200 g"
      ]
    ],
    "steps": [
      "Faites cuire le riz dans l’eau puis égouttez-le.",
      "Coupez le poulet et la courgette en morceaux.",
      "Faites cuire le poulet à cœur dans une poêle antiadhésive, puis ajoutez la courgette et poursuivez la cuisson jusqu’à ce qu’elle soit tendre.",
      "Servez avec le riz."
    ],
    "category": "LUNCH",
    "minutes": 35,
    "vegetarian": false,
    "photoFile": "poulet-riz-courgette.webp",
    "photoBrief": "Poulet découpé, riz blanc et morceaux de courgette, sans sauce ni garniture ajoutée."
  },
  {
    "id": "poulet-tomate",
    "name": "Poulet et riz aux légumes",
    "portions": 2,
    "ingredients": [
      [
        "poulet",
        "250 g"
      ],
      [
        "riz",
        "140 g"
      ],
      [
        "courgette",
        "200 g"
      ],
      [
        "tomate",
        "240 g"
      ]
    ],
    "steps": [
      "Faites cuire le riz dans l’eau.",
      "Coupez le poulet, la courgette et les tomates.",
      "Faites cuire le poulet à cœur dans une poêle antiadhésive. Ajoutez les légumes et laissez mijoter jusqu’à ce qu’ils soient tendres.",
      "Servez les légumes et le poulet avec le riz."
    ],
    "category": "LUNCH",
    "minutes": 35,
    "vegetarian": false,
    "photoFile": "poulet-tomate.webp",
    "photoBrief": "Poulet découpé avec riz blanc, courgette et tomate, sans autres ingrédients."
  },
  {
    "id": "riz-courgette",
    "name": "Riz à la courgette",
    "portions": 2,
    "ingredients": [
      [
        "riz",
        "140 g"
      ],
      [
        "courgette",
        "400 g"
      ]
    ],
    "steps": [
      "Faites cuire le riz dans l’eau.",
      "Coupez les courgettes et faites-les cuire à la vapeur jusqu’à ce qu’elles soient tendres.",
      "Égouttez le riz et mélangez-le aux courgettes."
    ],
    "category": "DINNER",
    "minutes": 30,
    "vegetarian": true,
    "photoFile": "riz-courgette.webp",
    "photoBrief": "Riz blanc et morceaux de courgette, sans avocat ni autre légume."
  },
  {
    "id": "omelette",
    "name": "Omelette à la courgette",
    "portions": 2,
    "ingredients": [
      [
        "oeuf",
        "200 g"
      ],
      [
        "courgette",
        "200 g"
      ]
    ],
    "steps": [
      "Coupez la courgette et faites-la cuire dans une poêle antiadhésive.",
      "Battez les œufs, versez-les sur la courgette.",
      "Laissez cuire jusqu’à ce que les œufs soient pris, puis servez."
    ],
    "category": "BREAKFAST",
    "minutes": 20,
    "vegetarian": true,
    "photoFile": "omelette.webp",
    "photoBrief": "Omelette cuite avec morceaux de courgette, sans pain."
  },
  {
    "id": "salade",
    "name": "Salade de pois chiches",
    "portions": 2,
    "ingredients": [
      [
        "pois-chiches",
        "250 g"
      ],
      [
        "tomate",
        "240 g"
      ],
      [
        "concombre",
        "150 g"
      ]
    ],
    "steps": [
      "Rincez et égouttez les pois chiches cuits.",
      "Lavez et découpez les tomates et le concombre.",
      "Mélangez le tout et servez."
    ],
    "category": "LUNCH",
    "minutes": 15,
    "vegetarian": true,
    "photoFile": "salade.webp",
    "photoBrief": "Pois chiches, tomate et concombre en salade, sans avocat ni autre garniture."
  },
  {
    "id": "pates-tomate",
    "name": "Pâtes à la tomate et au fromage",
    "portions": 2,
    "ingredients": [
      [
        "pates",
        "160 g"
      ],
      [
        "tomate",
        "360 g"
      ],
      [
        "fromage",
        "40 g"
      ]
    ],
    "steps": [
      "Faites cuire les pâtes dans l’eau.",
      "Coupez les tomates et faites-les mijoter dans une casserole avec un peu d’eau.",
      "Égouttez les pâtes, mélangez avec les tomates et ajoutez le fromage râpé."
    ],
    "category": "DINNER",
    "minutes": 30,
    "vegetarian": true,
    "photoFile": "pates-tomate.webp",
    "photoBrief": "Pâtes à la tomate parsemées de cheddar, sans pesto."
  },
  {
    "id": "porridge",
    "name": "Porridge à la banane",
    "portions": 2,
    "ingredients": [
      [
        "avoine",
        "80 g"
      ],
      [
        "lait",
        "300 g"
      ],
      [
        "banane",
        "120 g"
      ]
    ],
    "steps": [
      "Chauffez doucement le lait et les flocons d’avoine en remuant jusqu’à épaississement.",
      "Coupez la banane en rondelles.",
      "Répartissez le porridge dans deux bols et ajoutez la banane."
    ],
    "category": "BREAKFAST",
    "minutes": 15,
    "vegetarian": true,
    "photoFile": "porridge.webp",
    "photoBrief": "Porridge d’avoine au lait avec rondelles de banane uniquement."
  },
  {
    "id": "pates-courgette",
    "name": "Pâtes à la courgette",
    "portions": 2,
    "ingredients": [
      [
        "pates",
        "160 g"
      ],
      [
        "courgette",
        "400 g"
      ],
      [
        "fromage",
        "30 g"
      ]
    ],
    "steps": [
      "Faites cuire les pâtes dans l’eau.",
      "Coupez les courgettes et faites-les cuire à la vapeur.",
      "Mélangez les pâtes égouttées, les courgettes et le fromage."
    ],
    "category": "DINNER",
    "minutes": 30,
    "vegetarian": true,
    "photoFile": "pates-courgette.webp",
    "photoBrief": "Pâtes et morceaux de courgette avec cheddar râpé, sans pesto."
  },
  {
    "id": "salade-riz",
    "name": "Salade de riz et pois chiches",
    "portions": 2,
    "ingredients": [
      [
        "riz",
        "120 g"
      ],
      [
        "pois-chiches",
        "200 g"
      ],
      [
        "tomate",
        "240 g"
      ],
      [
        "concombre",
        "150 g"
      ]
    ],
    "steps": [
      "Faites cuire le riz, puis refroidissez-le rapidement.",
      "Rincez les pois chiches cuits et coupez les légumes.",
      "Mélangez les ingrédients et servez ; conservez au frais si le repas est différé."
    ],
    "category": "LUNCH",
    "minutes": 30,
    "vegetarian": true,
    "photoFile": "salade-riz.webp",
    "photoBrief": "Riz blanc refroidi, pois chiches, tomate et concombre en salade."
  },
  {
    "id": "omelette-tomate",
    "name": "Omelette tomate et fromage",
    "portions": 2,
    "ingredients": [
      [
        "oeuf",
        "200 g"
      ],
      [
        "tomate",
        "240 g"
      ],
      [
        "fromage",
        "30 g"
      ]
    ],
    "steps": [
      "Coupez les tomates et chauffez-les dans une poêle antiadhésive.",
      "Battez les œufs puis versez-les sur les tomates.",
      "Ajoutez le fromage et poursuivez la cuisson jusqu’à ce que les œufs soient pris."
    ],
    "category": "DINNER",
    "minutes": 20,
    "vegetarian": true,
    "photoFile": "omelette-tomate.webp",
    "photoBrief": "Omelette cuite à la tomate et au cheddar, sans pain."
  },
  {
    "id": "bol-avoine",
    "name": "Bol avoine, lait et banane",
    "portions": 1,
    "ingredients": [
      [
        "avoine",
        "40 g"
      ],
      [
        "lait",
        "150 g"
      ],
      [
        "banane",
        "120 g"
      ]
    ],
    "steps": [
      "Versez les flocons d’avoine et le lait dans un bol.",
      "Laissez les flocons s’hydrater quelques minutes.",
      "Coupez la banane et ajoutez-la juste avant de servir."
    ],
    "category": "BREAKFAST",
    "minutes": 10,
    "vegetarian": true,
    "photoFile": "bol-avoine.webp",
    "photoBrief": "Bol de flocons d’avoine hydratés au lait et de rondelles de banane."
  },
  {
    "id": "poulet-pates",
    "name": "Poulet et pâtes à la tomate",
    "portions": 2,
    "ingredients": [
      [
        "poulet",
        "250 g"
      ],
      [
        "pates",
        "160 g"
      ],
      [
        "tomate",
        "360 g"
      ]
    ],
    "steps": [
      "Faites cuire les pâtes dans l’eau.",
      "Coupez le poulet et les tomates, puis faites cuire le poulet à cœur dans une poêle antiadhésive.",
      "Ajoutez les tomates, laissez mijoter et servez avec les pâtes égouttées."
    ],
    "category": "LUNCH",
    "minutes": 30,
    "vegetarian": false,
    "photoFile": "poulet-pates.webp",
    "photoBrief": "Pâtes à la tomate avec morceaux de poulet, sans riz."
  },
  {
    "id": "pois-chiches-courgette",
    "name": "Pois chiches aux courgettes",
    "portions": 2,
    "ingredients": [
      [
        "pois-chiches",
        "300 g"
      ],
      [
        "courgette",
        "400 g"
      ],
      [
        "tomate",
        "240 g"
      ]
    ],
    "steps": [
      "Lavez et coupez les légumes.",
      "Faites cuire les légumes dans une casserole avec un peu d’eau.",
      "Ajoutez les pois chiches déjà cuits et réchauffez le tout avant de servir."
    ],
    "category": "DINNER",
    "minutes": 30,
    "vegetarian": true,
    "photoFile": "pois-chiches-courgette.webp",
    "photoBrief": "Plat chaud de pois chiches, courgettes et tomates, sans autres légumes."
  },
  {
    "id": "pancakes-avoine",
    "name": "Pancakes à l’avoine",
    "category": "BREAKFAST",
    "portions": 2,
    "minutes": 20,
    "ingredients": [
      [
        "avoine",
        "80 g"
      ],
      [
        "banane",
        "120 g"
      ],
      [
        "oeuf",
        "100 g"
      ],
      [
        "lait",
        "100 g"
      ]
    ],
    "steps": [
      "Mixez les flocons d’avoine, la banane, les œufs et le lait pour obtenir une pâte.",
      "Chauffez une poêle antiadhésive et versez de petites louches de pâte.",
      "Faites cuire les deux faces jusqu’à ce que le centre soit pris, puis répartissez en deux portions."
    ],
    "photoFile": "pancakes-avoine.webp",
    "photoBrief": "Petits pancakes dorés empilés, quelques rondelles de banane, sans sirop ni garniture supplémentaire.",
    "vegetarian": true
  },
  {
    "id": "tartines-avocat",
    "name": "Tartines à l’avocat",
    "category": "BREAKFAST",
    "portions": 2,
    "minutes": 10,
    "ingredients": [
      [
        "pain-complet",
        "80 g"
      ],
      [
        "avocat",
        "100 g"
      ],
      [
        "tomate",
        "120 g"
      ]
    ],
    "steps": [
      "Faites légèrement griller le pain complet.",
      "Écrasez la chair de l’avocat et coupez la tomate en petits morceaux.",
      "Répartissez l’avocat et la tomate sur les tartines, puis servez immédiatement."
    ],
    "photoFile": "tartines-avocat.webp",
    "photoBrief": "Deux tartines de pain complet couvertes d’avocat écrasé et de dés de tomate, sans œuf.",
    "vegetarian": true
  },
  {
    "id": "smoothie-bowl",
    "name": "Smoothie bowl",
    "category": "BREAKFAST",
    "portions": 1,
    "minutes": 10,
    "ingredients": [
      [
        "banane",
        "120 g"
      ],
      [
        "fraise",
        "150 g"
      ],
      [
        "yaourt",
        "125 g"
      ],
      [
        "avoine",
        "20 g"
      ]
    ],
    "steps": [
      "Lavez et équeutez les fraises, puis coupez la banane.",
      "Mixez les fruits avec le yaourt pour une préparation épaisse.",
      "Versez dans un bol et répartissez les flocons d’avoine dessus."
    ],
    "photoFile": "smoothie-bowl.webp",
    "photoBrief": "Bol rose de fraise et banane, fine garniture de flocons d’avoine, sans graines ni fruits ajoutés.",
    "vegetarian": true
  },
  {
    "id": "yaourt-granola",
    "name": "Yaourt et granola",
    "category": "BREAKFAST",
    "portions": 2,
    "minutes": 20,
    "ingredients": [
      [
        "yaourt",
        "250 g"
      ],
      [
        "avoine",
        "50 g"
      ],
      [
        "amande",
        "20 g"
      ],
      [
        "miel",
        "10 g"
      ]
    ],
    "steps": [
      "Mélangez les flocons d’avoine et les amandes concassées avec le miel.",
      "Faites dorer au four à 160 °C en surveillant et laissez refroidir.",
      "Répartissez le yaourt dans deux bols et ajoutez le granola juste avant de servir."
    ],
    "photoFile": "yaourt-granola.webp",
    "photoBrief": "Deux bols de yaourt nature avec granola d’avoine et amandes, sans fruits.",
    "vegetarian": true
  },
  {
    "id": "salade-quinoa",
    "name": "Salade de quinoa",
    "category": "LUNCH",
    "portions": 2,
    "minutes": 25,
    "ingredients": [
      [
        "quinoa",
        "120 g"
      ],
      [
        "pois-chiches",
        "150 g"
      ],
      [
        "tomate",
        "240 g"
      ],
      [
        "concombre",
        "150 g"
      ],
      [
        "huile-olive",
        "10 g"
      ]
    ],
    "steps": [
      "Rincez le quinoa puis faites-le cuire dans l’eau selon les indications du paquet ; égouttez et laissez refroidir.",
      "Rincez les pois chiches cuits et coupez les tomates et le concombre.",
      "Mélangez le quinoa, les légumes et les pois chiches avec l’huile d’olive, puis répartissez en deux portions."
    ],
    "photoFile": "salade-quinoa.webp",
    "photoBrief": "Salade de quinoa avec pois chiches, tomate et concombre, sans fromage ni avocat.",
    "vegetarian": true
  },
  {
    "id": "saumon-legumes",
    "name": "Saumon aux légumes",
    "category": "DINNER",
    "portions": 2,
    "minutes": 30,
    "ingredients": [
      [
        "saumon",
        "250 g"
      ],
      [
        "brocoli",
        "300 g"
      ],
      [
        "carotte",
        "200 g"
      ],
      [
        "huile-olive",
        "10 g"
      ]
    ],
    "steps": [
      "Préchauffez le four à 180 °C et coupez les carottes et les brocolis.",
      "Disposez les légumes et le saumon dans un plat et répartissez l’huile d’olive.",
      "Faites cuire jusqu’à ce que le saumon soit cuit à cœur et les légumes tendres, puis répartissez en deux portions."
    ],
    "photoFile": "saumon-legumes.webp",
    "photoBrief": "Filet de saumon cuit avec brocoli et carottes, sans riz ni citron ajouté.",
    "vegetarian": false
  },
  {
    "id": "soupe-lentilles",
    "name": "Soupe de lentilles",
    "category": "DINNER",
    "portions": 2,
    "minutes": 35,
    "ingredients": [
      [
        "lentille",
        "120 g"
      ],
      [
        "carotte",
        "150 g"
      ],
      [
        "oignon",
        "100 g"
      ],
      [
        "huile-olive",
        "10 g"
      ]
    ],
    "steps": [
      "Rincez les lentilles sèches, épluchez et coupez les légumes.",
      "Faites revenir doucement l’oignon avec l’huile puis ajoutez la carotte, les lentilles et 600 ml d’eau.",
      "Laissez mijoter jusqu’à ce que les lentilles soient tendres ; ajoutez de l’eau si nécessaire et servez."
    ],
    "photoFile": "soupe-lentilles.webp",
    "photoBrief": "Soupe épaisse de lentilles avec petits morceaux de carotte et d’oignon, sans crème ni pain.",
    "vegetarian": true
  },
  {
    "id": "energy-balls",
    "name": "Energy balls",
    "category": "SNACK",
    "portions": 6,
    "minutes": 15,
    "ingredients": [
      [
        "avoine",
        "60 g"
      ],
      [
        "datte",
        "100 g"
      ],
      [
        "beurre-cacahuete",
        "30 g"
      ]
    ],
    "steps": [
      "Dénoyautez les dattes si nécessaire et mixez-les avec les flocons d’avoine.",
      "Ajoutez le beurre de cacahuète et mélangez pour former une pâte.",
      "Formez six boules de même taille et réservez au frais avant de servir."
    ],
    "photoFile": "energy-balls.webp",
    "photoBrief": "Six petites boules d’avoine, dattes et beurre de cacahuète, sans chocolat ni noix de coco.",
    "vegetarian": true
  },
  {
    "id": "smoothie-banane",
    "name": "Smoothie banane",
    "category": "SNACK",
    "portions": 1,
    "minutes": 5,
    "ingredients": [
      [
        "banane",
        "120 g"
      ],
      [
        "lait",
        "200 g"
      ],
      [
        "avoine",
        "20 g"
      ]
    ],
    "steps": [
      "Coupez la banane en morceaux.",
      "Mixez la banane avec le lait et les flocons d’avoine.",
      "Versez dans un verre et consommez rapidement, sans ajouter de sucre."
    ],
    "photoFile": "smoothie-banane.webp",
    "photoBrief": "Grand verre de smoothie beige à la banane et au lait, sans crème ni chocolat.",
    "vegetarian": true
  },
  {
    "id": "fromage-blanc-fruits",
    "name": "Fromage blanc aux fruits",
    "category": "SNACK",
    "portions": 2,
    "minutes": 10,
    "ingredients": [
      [
        "fromage-blanc",
        "250 g"
      ],
      [
        "fraise",
        "150 g"
      ],
      [
        "banane",
        "100 g"
      ]
    ],
    "steps": [
      "Lavez et équeutez les fraises, puis épluchez la banane.",
      "Coupez les fruits en morceaux.",
      "Répartissez le fromage blanc dans deux bols et ajoutez les fruits juste avant de servir."
    ],
    "photoFile": "fromage-blanc-fruits.webp",
    "photoBrief": "Deux bols de fromage blanc avec fraises et banane uniquement, sans granola.",
    "vegetarian": true
  },
  {
    "id": "barre-avoine",
    "name": "Barre d’avoine",
    "category": "SNACK",
    "portions": 4,
    "minutes": 30,
    "ingredients": [
      [
        "avoine",
        "100 g"
      ],
      [
        "banane",
        "120 g"
      ],
      [
        "miel",
        "20 g"
      ],
      [
        "amande",
        "20 g"
      ]
    ],
    "steps": [
      "Écrasez la banane et mélangez-la aux flocons d’avoine, au miel et aux amandes concassées.",
      "Tassez dans un petit moule tapissé et faites cuire à 170 °C pendant environ 20 minutes en surveillant.",
      "Laissez refroidir complètement puis découpez quatre barres de même taille."
    ],
    "photoFile": "barre-avoine.webp",
    "photoBrief": "Quatre barres d’avoine dorées avec morceaux d’amande, sans chocolat ni fruits secs ajoutés.",
    "vegetarian": true
  },
  {
    "id": "smoothie-fraise",
    "name": "Smoothie à la fraise",
    "category": "DRINK",
    "mealType": "SNACK",
    "portions": 1,
    "minutes": 5,
    "ingredients": [
      [
        "fraise",
        "150 g"
      ],
      [
        "lait",
        "150 g"
      ],
      [
        "yaourt",
        "125 g"
      ]
    ],
    "steps": [
      "Lavez et équeutez les fraises, puis pesez 150 g de pulpe.",
      "Mixez les fraises, le lait et le yaourt nature jusqu’à obtenir une boisson homogène.",
      "Versez dans un grand verre et consommez rapidement, sans sucre ajouté."
    ],
    "photoBrief": "Smoothie rose à la fraise, au lait et au yaourt nature dans un grand verre ; sans sucre, crème, graines ni garniture supplémentaire.",
    "vegetarian": true,
    "photoFile": "smoothie-fraise.webp"
  },
  {
    "id": "cafe-glace",
    "name": "Café glacé au lait",
    "category": "DRINK",
    "mealType": "SNACK",
    "portions": 1,
    "minutes": 5,
    "ingredients": [
      [
        "cafe-filtre",
        "100 g"
      ],
      [
        "lait",
        "150 g"
      ],
      [
        "eau",
        "50 g"
      ]
    ],
    "steps": [
      "Préparez un café filtre non sucré et laissez-le refroidir ; pesez 100 g de café liquide.",
      "Placez 50 g de glaçons d’eau potable dans un verre.",
      "Versez le café refroidi puis les 150 g de lait. Mélangez et servez sans sucre ajouté."
    ],
    "nutritionNote": "Le café est pesé : 100 g de café infusé (environ 100 ml), pas 100 g de café moulu. Les 50 g d’eau correspondent aux glaçons ; leur fonte ne change pas les calories. Le refroidissement du café est à anticiper.",
    "photoBrief": "Café glacé au lait dans un verre, café brun et lait en mélange ou en couches, avec glaçons ; sans sucre, crème ni sirop.",
    "vegetarian": true,
    "photoFile": "cafe-glace.webp"
  },
  {
    "id": "eau-citron-concombre",
    "name": "Eau citron-concombre",
    "category": "DRINK",
    "mealType": "SNACK",
    "portions": 1,
    "minutes": 5,
    "ingredients": [
      [
        "eau",
        "300 g"
      ],
      [
        "citron",
        "30 g"
      ],
      [
        "concombre",
        "50 g"
      ]
    ],
    "steps": [
      "Pesez 300 g d’eau potable, soit environ 300 ml. Lavez le concombre et pelez le citron.",
      "Coupez 30 g de pulpe de citron sans pépins et 50 g de concombre en petits morceaux, puis ajoutez-les à l’eau.",
      "Servez dans un grand verre. Cette version chiffrée prévoit de boire l’eau et de consommer tous les morceaux de citron et de concombre."
    ],
    "nutritionNote": "Calcul valable uniquement si les 30 g de citron et 50 g de concombre sont consommés. S’ils servent seulement à infuser puis sont jetés, leurs valeurs complètes ne doivent pas être comptées : les apports diffusés dans l’eau ne sont pas quantifiés ici. Une infusion seule ne doit pas être assimilée à cette portion ni à zéro calorie.",
    "photoBrief": "Grand verre d’eau avec petits morceaux de citron sans peau et concombre, destinés à être consommés ; sans menthe, sucre ou autre fruit.",
    "vegetarian": true,
    "photoFile": "eau-citron-concombre.webp"
  },
  {
    "id": "tartines-banane",
    "name": "Tartines banane et beurre de cacahuète",
    "category": "SNACK",
    "mealType": "SNACK",
    "portions": 1,
    "minutes": 5,
    "ingredients": [
      [
        "pain-complet",
        "80 g"
      ],
      [
        "banane",
        "100 g"
      ],
      [
        "beurre-cacahuete",
        "20 g"
      ]
    ],
    "steps": [
      "Pesez 80 g de pain complet et faites-le légèrement griller si souhaité.",
      "Étalez 20 g de beurre de cacahuète lisse sans sel sur le pain.",
      "Ajoutez les rondelles de 100 g de banane épluchée, puis servez sans autre garniture."
    ],
    "photoBrief": "Tartines de pain complet avec beurre de cacahuète et rondelles de banane ; sans miel, chocolat, graines ni noix ajoutées.",
    "vegetarian": true,
    "photoFile": "tartines-banane.webp"
  },
  {
    "id": "wrap-poulet",
    "name": "Wrap protéiné au poulet",
    "category": "LUNCH",
    "mealType": "LUNCH",
    "portions": 1,
    "minutes": 15,
    "ingredients": [
      [
        "tortilla-complete",
        "60 g"
      ],
      [
        "poulet-cuit",
        "100 g"
      ],
      [
        "tomate",
        "60 g"
      ],
      [
        "concombre",
        "50 g"
      ],
      [
        "yaourt",
        "30 g"
      ]
    ],
    "steps": [
      "Utilisez 100 g de blanc de poulet déjà cuit sans peau et coupez-le en morceaux. Lavez et coupez la tomate et le concombre.",
      "Réchauffez une tortilla complète de 60 g selon les indications du paquet et étalez les 30 g de yaourt nature.",
      "Garnissez avec le poulet, les 60 g de tomate et les 50 g de concombre, puis repliez et roulez le wrap."
    ],
    "nutritionNote": "Les 100 g de poulet sont pesés après cuisson et correspondent à la référence de blanc rôti. Le temps de 15 minutes suppose le poulet déjà cuit. La tortilla utilise une référence USDA complète prête à réchauffer, pas une farine crue.",
    "photoBrief": "Wrap de tortilla complète coupé en deux avec poulet cuit, tomate, concombre et yaourt nature visibles ; sans laitue, sauce ou épices ajoutées.",
    "vegetarian": false,
    "photoFile": "wrap-poulet.webp"
  },
  {
    "id": "oeufs-avocat",
    "name": "Œufs durs et avocat",
    "category": "SNACK",
    "mealType": "SNACK",
    "portions": 1,
    "minutes": 10,
    "ingredients": [
      [
        "oeuf-dur",
        "100 g"
      ],
      [
        "avocat",
        "100 g"
      ]
    ],
    "steps": [
      "Utilisez 100 g d’œufs déjà cuits durs et écalés, puis coupez-les en deux.",
      "Prélevez et pesez 100 g de chair d’avocat, sans peau ni noyau. Coupez-la en lamelles.",
      "Disposez les œufs et l’avocat sur une assiette et servez immédiatement, sans sauce ni garniture."
    ],
    "nutritionNote": "Les œufs sont pesés durs, sans coquille. Les 10 minutes concernent l’assemblage avec des œufs déjà cuits ; si vous partez d’œufs crus, prévoyez en plus leur cuisson et leur refroidissement.",
    "photoBrief": "Œufs durs coupés en deux avec lamelles d’avocat sur une assiette ; sans pain, sel visible, poivre, citron ni herbes.",
    "vegetarian": true,
    "photoFile": "oeufs-avocat.webp"
  }
]

export function ingredientName(id) { return INGREDIENTS.find(([key]) => key === id)?.[1] ?? id }
export function normalizeRecipeText(value) { return value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe') }
export function searchIngredients(query) { return INGREDIENTS.filter(([,label]) => normalizeRecipeText(label).includes(normalizeRecipeText(query.trim()))) }
export function filterRecipeLibrary({query='',category='',vegetarian=false,quick=false}={}) {
  return RECIPES.filter(recipe => normalizeRecipeText(recipe.name).includes(normalizeRecipeText(query.trim())) && (!category || recipe.category===category) && (!vegetarian || recipe.vegetarian) && (!quick || recipe.minutes<=30))
}
export function findRecipes(selected, onlyReady=false, filters={}) {
  if(!selected.length)return []
  const available=new Set(selected)
  return filterRecipeLibrary(filters).map(recipe=>({...recipe,missing:recipe.ingredients.filter(([id])=>!available.has(id)).map(([id])=>id)}))
    .filter(recipe=>recipe.ingredients.some(([id])=>available.has(id)) && (!onlyReady || !recipe.missing.length))
    .sort((a,b)=>a.missing.length-b.missing.length)
}
