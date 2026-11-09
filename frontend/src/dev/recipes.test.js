import test from 'node:test'
import assert from 'node:assert/strict'
import { RECIPES, INGREDIENTS, findRecipes, searchIngredients } from './recipes.js'

test('chicken rice zucchini ranks ready recipes ahead of missing ingredients', () => {
  const recipes = findRecipes(['poulet', 'riz', 'courgette'])
  assert.equal(recipes[0].id, 'poulet-riz-courgette')
  assert.deepEqual(recipes.find(r => r.id === 'poulet-tomate').missing, ['tomate'])
  assert.ok(recipes.every((r, i) => i === 0 || r.missing.length >= recipes[i-1].missing.length))
  assert.ok(findRecipes(['poulet', 'riz', 'courgette'], true).every(r => r.missing.length === 0))
})
test('empty, unrelated, and ready-only without complete recipes have no results', () => {
  assert.deepEqual(findRecipes([]), [])
  assert.deepEqual(findRecipes(['unknown']), [])
  assert.deepEqual(findRecipes(['poulet'], true), [])
})
test('search ignores accents and all thirteen local recipes have complete content', () => {
  assert.ok(searchIngredients('PATES').some(([id]) => id === 'pates'))
  assert.ok(searchIngredients('oeuf').some(([id]) => id === 'oeuf'))
  assert.equal(RECIPES.length, 13)
  for (const recipe of RECIPES) {
    assert.ok(recipe.name.length <= 120 && recipe.portions > 0 && recipe.steps.length >= 3)
    for (const [id, quantity] of recipe.ingredients) assert.ok(INGREDIENTS.some(([key]) => key === id) && quantity)
  }
})

test('recipe filters preserve ingredient ranking and distinguish breakfast, vegetarian and quick dishes', () => {
  assert.ok(findRecipes(['avoine'], false, { category: 'BREAKFAST' }).every(r => r.category === 'BREAKFAST'))
  const vegetarian = findRecipes(['riz', 'courgette', 'poulet'], false, { vegetarian: true })
  assert.ok(vegetarian.length > 0 && vegetarian.every(r => r.vegetarian))
  assert.ok(findRecipes(['poulet'], false, { quick: true }).every(r => r.minutes <= 30))
  assert.deepEqual(findRecipes(['poulet'], false, { category: 'BREAKFAST' }), [])
})
