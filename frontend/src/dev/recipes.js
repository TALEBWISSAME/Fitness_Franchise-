// Local catalogue; quantities are for the stated number of portions.
export const INGREDIENTS = [
  ['poulet', 'Poulet'], ['riz', 'Riz'], ['courgette', 'Courgette'], ['tomate', 'Tomate'],
  ['oeuf', 'Œuf'], ['pois-chiches', 'Pois chiches'], ['concombre', 'Concombre'],
  ['pates', 'Pâtes'], ['fromage', 'Fromage'], ['avoine', 'Flocons d’avoine'], ['lait', 'Lait'], ['banane', 'Banane'],
]

export const RECIPES = [
  { id: 'poulet-riz-courgette', name: 'Poulet, riz et courgette', portions: 2,
    ingredients: [['poulet', '250 g'], ['riz', '140 g cru'], ['courgette', '1']],
    steps: ['Faites cuire le riz dans l’eau puis égouttez-le.', 'Coupez le poulet et la courgette en morceaux.', 'Faites cuire le poulet à cœur dans une poêle antiadhésive, puis ajoutez la courgette et poursuivez la cuisson jusqu’à ce qu’elle soit tendre.', 'Servez avec le riz.'] },
  { id: 'poulet-tomate', name: 'Poulet et riz aux légumes', portions: 2,
    ingredients: [['poulet', '250 g'], ['riz', '140 g cru'], ['courgette', '1'], ['tomate', '2']],
    steps: ['Faites cuire le riz dans l’eau.', 'Coupez le poulet, la courgette et les tomates.', 'Faites cuire le poulet à cœur dans une poêle antiadhésive. Ajoutez les légumes et laissez mijoter jusqu’à ce qu’ils soient tendres.', 'Servez les légumes et le poulet avec le riz.'] },
  { id: 'riz-courgette', name: 'Riz à la courgette', portions: 2,
    ingredients: [['riz', '140 g cru'], ['courgette', '2']],
    steps: ['Faites cuire le riz dans l’eau.', 'Coupez les courgettes et faites-les cuire à la vapeur jusqu’à ce qu’elles soient tendres.', 'Égouttez le riz et mélangez-le aux courgettes.'] },
  { id: 'omelette', name: 'Omelette à la courgette', portions: 2,
    ingredients: [['oeuf', '4'], ['courgette', '1']],
    steps: ['Coupez la courgette et faites-la cuire dans une poêle antiadhésive.', 'Battez les œufs, versez-les sur la courgette.', 'Laissez cuire jusqu’à ce que les œufs soient pris, puis servez.'] },
  { id: 'salade', name: 'Salade de pois chiches', portions: 2,
    ingredients: [['pois-chiches', '250 g cuits'], ['tomate', '2'], ['concombre', '½']],
    steps: ['Rincez et égouttez les pois chiches cuits.', 'Lavez et découpez les tomates et le concombre.', 'Mélangez le tout et servez.'] },
  { id: 'pates-tomate', name: 'Pâtes à la tomate et au fromage', portions: 2,
    ingredients: [['pates', '160 g crues'], ['tomate', '3'], ['fromage', '40 g']],
    steps: ['Faites cuire les pâtes dans l’eau.', 'Coupez les tomates et faites-les mijoter dans une casserole avec un peu d’eau.', 'Égouttez les pâtes, mélangez avec les tomates et ajoutez le fromage râpé.'] },
  { id: 'porridge', name: 'Porridge à la banane', portions: 2,
    ingredients: [['avoine', '80 g'], ['lait', '300 ml'], ['banane', '1']],
    steps: ['Chauffez doucement le lait et les flocons d’avoine en remuant jusqu’à épaississement.', 'Coupez la banane en rondelles.', 'Répartissez le porridge dans deux bols et ajoutez la banane.'] },
  { id: 'pates-courgette', name: 'Pâtes à la courgette', portions: 2,
    ingredients: [['pates', '160 g crues'], ['courgette', '2'], ['fromage', '30 g']],
    steps: ['Faites cuire les pâtes dans l’eau.', 'Coupez les courgettes et faites-les cuire à la vapeur.', 'Mélangez les pâtes égouttées, les courgettes et le fromage.'] },
  { id: 'salade-riz', name: 'Salade de riz et pois chiches', portions: 2,
    ingredients: [['riz', '120 g cru'], ['pois-chiches', '200 g cuits'], ['tomate', '2'], ['concombre', '½']],
    steps: ['Faites cuire le riz, puis refroidissez-le rapidement.', 'Rincez les pois chiches cuits et coupez les légumes.', 'Mélangez les ingrédients et servez ; conservez au frais si le repas est différé.'] },
  { id: 'omelette-tomate', name: 'Omelette tomate et fromage', portions: 2,
    ingredients: [['oeuf', '4'], ['tomate', '2'], ['fromage', '30 g']],
    steps: ['Coupez les tomates et chauffez-les dans une poêle antiadhésive.', 'Battez les œufs puis versez-les sur les tomates.', 'Ajoutez le fromage et poursuivez la cuisson jusqu’à ce que les œufs soient pris.'] },
  { id: 'bol-avoine', name: 'Bol avoine, lait et banane', portions: 1,
    ingredients: [['avoine', '40 g'], ['lait', '150 ml'], ['banane', '1']],
    steps: ['Versez les flocons d’avoine et le lait dans un bol.', 'Laissez les flocons s’hydrater quelques minutes.', 'Coupez la banane et ajoutez-la juste avant de servir.'] },
  { id: 'poulet-pates', name: 'Poulet et pâtes à la tomate', portions: 2,
    ingredients: [['poulet', '250 g'], ['pates', '160 g crues'], ['tomate', '3']],
    steps: ['Faites cuire les pâtes dans l’eau.', 'Coupez le poulet et les tomates, puis faites cuire le poulet à cœur dans une poêle antiadhésive.', 'Ajoutez les tomates, laissez mijoter et servez avec les pâtes égouttées.'] },
  { id: 'pois-chiches-courgette', name: 'Pois chiches aux courgettes', portions: 2,
    ingredients: [['pois-chiches', '300 g cuits'], ['courgette', '2'], ['tomate', '2']],
    steps: ['Lavez et coupez les légumes.', 'Faites cuire les légumes dans une casserole avec un peu d’eau.', 'Ajoutez les pois chiches déjà cuits et réchauffez le tout avant de servir.'] },
].map(recipe => ({ ...recipe,
  category: ['porridge', 'bol-avoine'].includes(recipe.id) ? 'BREAKFAST' : 'MAIN',
  minutes: ({ 'poulet-riz-courgette': 35, 'poulet-tomate': 35, 'bol-avoine': 10, porridge: 15, omelette: 20, 'omelette-tomate': 20, salade: 15 })[recipe.id] ?? 30,
  vegetarian: !recipe.ingredients.some(([id]) => id === 'poulet'),
}))

export function ingredientName(id) { return INGREDIENTS.find(([key]) => key === id)?.[1] ?? id }
export function searchIngredients(query) {
  const normalize = value => value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe')
  return INGREDIENTS.filter(([, label]) => normalize(label).includes(normalize(query.trim())))
}
export function findRecipes(selected, onlyReady = false, filters = {}) {
  if (!selected.length) return []
  const available = new Set(selected)
  return RECIPES.map(recipe => ({ ...recipe, missing: recipe.ingredients.filter(([id]) => !available.has(id)).map(([id]) => id) }))
    .filter(recipe => (!filters.category || recipe.category === filters.category) && (!filters.vegetarian || recipe.vegetarian) && (!filters.quick || recipe.minutes <= 30))
    .filter(recipe => recipe.ingredients.some(([id]) => available.has(id)) && (!onlyReady || recipe.missing.length === 0))
    .sort((a, b) => a.missing.length - b.missing.length)
}
