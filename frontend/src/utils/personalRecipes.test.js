import test from 'node:test'
import assert from 'node:assert/strict'
import { validateRecipe, recipePayload, personalRecipeMeal, recipePerPortion, validateRecipePhoto } from './personalRecipes.js'
import { consumedTotals, dayTotals } from './mealNutrition.js'

test('optional photo accepts JPEG/PNG up to 5MB and rejects unsupported, empty or oversized files', () => {
  assert.equal(validateRecipePhoto(null), null)
  assert.equal(validateRecipePhoto({ type: 'image/png', size: 5 * 1024 * 1024 }), null)
  assert.equal(validateRecipePhoto({ type: 'image/jpeg', size: 100 }), null)
  assert.ok(validateRecipePhoto({ type: 'image/svg+xml', size: 100 }))
  assert.ok(validateRecipePhoto({ type: 'image/png', size: 0 }))
  assert.ok(validateRecipePhoto({ type: 'image/png', size: 5 * 1024 * 1024 + 1 }))
})

test('personal recipe validation requires name, catalogue ingredients, positive grams and portions', () => {
  const valid = { name: 'Recette fictive', portions: 2, foods: [{ foodId: 20444, grams: 140 }], instructions: '' }
  assert.deepEqual(validateRecipe(valid), {})
  assert.ok(validateRecipe({ ...valid, name: ' ' }).name)
  assert.ok(validateRecipe({ ...valid, foods: [] }).foods)
  assert.ok(validateRecipe({ ...valid, portions: 0 }).portions)
  assert.ok(validateRecipe({ ...valid, foods: [{ foodId: 20444, grams: -1 }] })['food-0-grams'])
  assert.ok(validateRecipe({ ...valid, instructions: 'x'.repeat(3001) }).instructions)
})
test('reusing a recipe preserves trusted snapshots, never copies its database ID into meal ID, and counts only consumed portions', () => {
  const recipe = { id: 42, name: 'Plat fictif', portions: 2, foods: [
    { foodId: 20444, snapshotId: 'saved-rice', grams: 140, calories: 365 },
    { foodId: 11477, snapshotId: 'saved-zucchini', grams: 400, calories: 17 },
  ], instructions: 'Mélanger.' }
  const meal = personalRecipeMeal(recipe)
  assert.equal(meal.id, undefined)
  assert.equal(meal.recipeId, 'personal-42')
  assert.equal(consumedTotals(meal.foods, meal.portions, meal.consumedPortions).calories.value, 289.5)
  assert.equal(dayTotals([]).calories.value, 0)
  assert.deepEqual(recipePayload(recipe).foods[0], { foodId: 20444, snapshotId: 'saved-rice', grams: 140 })
  meal.foods[0].grams = 70
  assert.equal(recipe.foods[0].grams, 140)
})
test('per-portion values divide correctly even for fractional prepared portions, missing values and genuine zero', () => {
  const totals = recipePerPortion([{ grams: 150, calories: 120, protein: null, carbs: 0 }], 0.5)
  assert.equal(totals.calories.value, 360)
  assert.equal(totals.protein.value, null)
  assert.equal(totals.carbs.value, 0)
  assert.equal(personalRecipeMeal({ id: 1, name: 'Fictif', portions: 0.5, foods: [] }).consumedPortions, 0.5)
})


test('optional recipe metadata preserves legacy blanks and validates bounded category, duration and description', () => {
  const legacy = { name: 'Recette historique fictive', portions: 2, foods: [{ foodId: 20444, grams: 140 }], instructions: '' }
  assert.deepEqual(validateRecipe(legacy), {})
  assert.equal(recipePayload(legacy).category, null)
  assert.equal(recipePayload(legacy).minutes, null)
  const current = { ...legacy, description: ' Bol maison ', category: 'LUNCH', minutes: '25' }
  assert.deepEqual(validateRecipe(current), {})
  assert.equal(recipePayload(current).description, 'Bol maison')
  assert.equal(recipePayload(current).minutes, 25)
  for (const minutes of ['0', '-1', '1.5', '1441', 'abc']) assert.ok(validateRecipe({ ...current, minutes }).minutes)
  assert.ok(validateRecipe({ ...current, category: 'UNKNOWN' }).category)
  assert.ok(validateRecipe({ ...current, description: 'x'.repeat(501) }).description)
  assert.equal(recipePayload({ ...legacy, description: ' ', category: '', minutes: '' }).description, null)
})
