import test from 'node:test'
import assert from 'node:assert/strict'
import { dayTotals, recipeMeal, NUTRIENTS } from './mealNutrition.js'
import { MEAL_TYPES } from './nutrition.js'
import { RECIPES, RECIPE_CATEGORIES } from '../dev/recipes.js'

const totals = (value, partial = false) => Object.fromEntries(NUTRIENTS.map(([key]) => [key, { value, partial }]))
test('all public recipes prefill a supported journal category; drinks stay snacks', () => {
  assert.deepEqual(RECIPE_CATEGORIES.map(([key]) => key), ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'DRINK'])
  for (const recipe of RECIPES) {
    const type = recipeMeal(recipe, recipe.portions).type
    assert.ok(MEAL_TYPES.some(([key]) => key === type))
    assert.equal(type, recipe.mealType ?? (recipe.category === 'DRINK' ? 'SNACK' : recipe.category))
  }
})
test('category subtotals sum consumed server totals and preserve partial values and real zeros', () => {
  const meals = [
    { type: 'BREAKFAST', totals: totals(0) },
    { type: 'LUNCH', totals: totals(289.5), dishTotals: totals(579) },
    { type: 'LUNCH', totals: totals(null) },
    { type: 'DINNER', totals: totals(100) },
    { type: 'SNACK', totals: totals(50) },
  ]
  const groups = MEAL_TYPES.map(([type]) => dayTotals(meals.filter(meal => meal.type === type)))
  assert.deepEqual(groups[0].calories, { value: 0, partial: false })
  assert.deepEqual(groups[1].calories, { value: 289.5, partial: true })
  assert.equal(groups.reduce((sum, group) => sum + group.calories.value, 0), dayTotals(meals).calories.value)
  assert.equal(dayTotals(meals).calories.value, 439.5)
  assert.equal(dayTotals(meals.filter(meal => meal.totals.calories.value == null)).calories.value, null)
})
