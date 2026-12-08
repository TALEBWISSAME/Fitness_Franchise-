import test from 'node:test'
import assert from 'node:assert/strict'
import { RECIPES, filterRecipeLibrary, RECIPE_FOOD_IDS } from '../dev/recipes.js'
import { resolvedRecipeMeal, recipePortionTotals } from './publicRecipes.js'
import { consumedTotals } from './mealNutrition.js'
// Test references verified against the official SR28 archive; never production fallback values.
const catalog = [
  {
    "id": 1116,
    "name": "Référence USDA SR28 vérifiée 1116",
    "calories": 61.0,
    "protein": 3.47,
    "carbs": 4.66,
    "fat": 3.25
  },
  {
    "id": 1129,
    "name": "Référence USDA SR28 vérifiée 1129",
    "calories": 155.0,
    "protein": 12.58,
    "carbs": 1.12,
    "fat": 10.61
  },
  {
    "id": 1211,
    "name": "Référence USDA SR28 vérifiée 1211",
    "calories": 61.0,
    "protein": 3.15,
    "carbs": 4.78,
    "fat": 3.27
  },
  {
    "id": 5064,
    "name": "Référence USDA SR28 vérifiée 5064",
    "calories": 165.0,
    "protein": 31.02,
    "carbs": 0.0,
    "fat": 3.57
  },
  {
    "id": 9037,
    "name": "Référence USDA SR28 vérifiée 9037",
    "calories": 160.0,
    "protein": 2.0,
    "carbs": 8.53,
    "fat": 14.66
  },
  {
    "id": 9040,
    "name": "Référence USDA SR28 vérifiée 9040",
    "calories": 89.0,
    "protein": 1.09,
    "carbs": 22.84,
    "fat": 0.33
  },
  {
    "id": 9150,
    "name": "Référence USDA SR28 vérifiée 9150",
    "calories": 29.0,
    "protein": 1.1,
    "carbs": 9.32,
    "fat": 0.3
  },
  {
    "id": 9316,
    "name": "Référence USDA SR28 vérifiée 9316",
    "calories": 32.0,
    "protein": 0.67,
    "carbs": 7.68,
    "fat": 0.3
  },
  {
    "id": 11205,
    "name": "Référence USDA SR28 vérifiée 11205",
    "calories": 15.0,
    "protein": 0.65,
    "carbs": 3.63,
    "fat": 0.11
  },
  {
    "id": 11529,
    "name": "Référence USDA SR28 vérifiée 11529",
    "calories": 18.0,
    "protein": 0.88,
    "carbs": 3.89,
    "fat": 0.2
  },
  {
    "id": 14209,
    "name": "Référence USDA SR28 vérifiée 14209",
    "calories": 1.0,
    "protein": 0.12,
    "carbs": 0.0,
    "fat": 0.02
  },
  {
    "id": 14411,
    "name": "Référence USDA SR28 vérifiée 14411",
    "calories": 0.0,
    "protein": 0.0,
    "carbs": 0.0,
    "fat": 0.0
  },
  {
    "id": 16398,
    "name": "Référence USDA SR28 vérifiée 16398",
    "calories": 598.0,
    "protein": 22.21,
    "carbs": 22.31,
    "fat": 51.36
  },
  {
    "id": 18075,
    "name": "Référence USDA SR28 vérifiée 18075",
    "calories": 252.0,
    "protein": 12.45,
    "carbs": 42.71,
    "fat": 3.5
  },
  {
    "id": 28295,
    "name": "Référence USDA SR28 vérifiée 28295",
    "calories": 310.0,
    "protein": 9.76,
    "carbs": 45.89,
    "fat": 9.76
  }
]
const expected = [
  {
    "id": "smoothie-fraise",
    "name": "Smoothie à la fraise",
    "calories": 215.75,
    "protein": 10.0675,
    "carbs": 24.515,
    "fat": 9.4175
  },
  {
    "id": "cafe-glace",
    "name": "Café glacé au lait",
    "calories": 92.5,
    "protein": 4.845,
    "carbs": 7.17,
    "fat": 4.925
  },
  {
    "id": "eau-citron-concombre",
    "name": "Eau citron-concombre",
    "calories": 16.2,
    "protein": 0.655,
    "carbs": 4.611,
    "fat": 0.145
  },
  {
    "id": "tartines-banane",
    "name": "Tartines banane et beurre de cacahuète",
    "calories": 410.2,
    "protein": 15.492,
    "carbs": 61.47,
    "fat": 13.402
  },
  {
    "id": "wrap-poulet",
    "name": "Wrap protéiné au poulet",
    "calories": 387.6,
    "protein": 38.77,
    "carbs": 33.081,
    "fat": 10.576
  },
  {
    "id": "oeufs-avocat",
    "name": "Œufs durs et avocat",
    "calories": 315.0,
    "protein": 14.58,
    "carbs": 9.65,
    "fat": 25.27
  }
]

test('six new recipes resolve exact catalogue IDs and nutritional values without altering the previous recipes', () => {
  assert.equal(RECIPES.length, 30)
  for (const reference of expected) {
    const recipe = RECIPES.find(entry => entry.id === reference.id)
    assert.equal(recipe.portions, 1)
    const totals = recipePortionTotals(recipe, catalog)
    for (const nutrient of ['calories', 'protein', 'carbs', 'fat']) {
      assert.ok(Math.abs(totals[nutrient].value - reference[nutrient]) < 1e-9, `${reference.id} ${nutrient}`)
      assert.equal(totals[nutrient].partial, false)
    }
    const prepared = resolvedRecipeMeal(recipe, 2, catalog)
    const eaten = consumedTotals(prepared.foods, 2, 0.5)
    assert.ok(Math.abs(eaten.calories.value - reference.calories / 2) < 1e-9)
    assert.equal(prepared.type, recipe.mealType)
  }
})
test('drink filters and cooked references stay distinct from journal meal types', () => {
  assert.deepEqual(filterRecipeLibrary({ category: 'DRINK' }).map(recipe => recipe.id), ['smoothie-fraise', 'cafe-glace', 'eau-citron-concombre'])
  assert.equal(filterRecipeLibrary({ query: 'café glacé' })[0].id, 'cafe-glace')
  assert.equal(RECIPE_FOOD_IDS['poulet-cuit'], 5064)
  assert.equal(RECIPE_FOOD_IDS['oeuf-dur'], 1129)
  assert.notEqual(RECIPE_FOOD_IDS['poulet-cuit'], RECIPE_FOOD_IDS.poulet)
  for (const recipe of filterRecipeLibrary({ category: 'DRINK' })) assert.equal(resolvedRecipeMeal(recipe, 1, catalog).type, 'SNACK')
})
test('flavoured water explicitly counts consumed pieces and does not claim zero for infusion-only', () => {
  const recipe = RECIPES.find(recipe => recipe.id === 'eau-citron-concombre')
  const meal = resolvedRecipeMeal(recipe, 1, catalog)
  assert.deepEqual(meal.foods.map(food => food.foodId), [14411, 9150, 11205])
  assert.match(recipe.nutritionNote, /uniquement si/)
  assert.match(meal.nutritionNote, /infuser puis sont jetés/)
  assert.equal(recipePortionTotals(recipe, catalog).calories.value, 16.2)
})
