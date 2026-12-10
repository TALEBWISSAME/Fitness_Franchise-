import test from 'node:test'
import assert from 'node:assert/strict'
import { RECIPES, INGREDIENTS, RECIPE_FOOD_IDS, filterRecipeLibrary, findRecipes, searchIngredients } from './recipes.js'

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
test('search ignores accents and all thirty local recipes have complete content', () => {
  assert.ok(searchIngredients('PATES').some(([id]) => id === 'pates'))
  assert.ok(searchIngredients('oeuf').some(([id]) => id === 'oeuf'))
  assert.equal(RECIPES.length, 30)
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


test('library is available without kitchen selection and searches names across accents and categories', () => {
  assert.equal(filterRecipeLibrary().length,30)
  assert.deepEqual(filterRecipeLibrary({query:'PÂTES'}).map(r=>r.id),['pates-tomate','pates-courgette','poulet-pates'])
  assert.ok(filterRecipeLibrary({category:'SNACK'}).length>=4)
  assert.ok(filterRecipeLibrary({category:'DINNER'}).every(r=>r.category==='DINNER'))
  assert.equal(filterRecipeLibrary({query:'introuvable'}).length,0)
  assert.equal(new Set(RECIPES.map(r=>r.id)).size,30)
})

test('every recipe has explicit edible grams, an explicit USDA or Ciqual food reference, and an image brief', () => {
  for(const recipe of RECIPES){
    assert.ok(['BREAKFAST','LUNCH','DINNER','SNACK','DRINK'].includes(recipe.category))
    assert.equal(recipe.photoFile,recipe.id+'.webp')
    assert.ok(recipe.photoBrief.length>20)
    for(const [key,amount]of recipe.ingredients){
      assert.match(amount,/^[0-9]+(?:\.[0-9]+)? g$/)
      assert.ok(parseFloat(amount)>0)
      assert.ok(Number.isInteger(RECIPE_FOOD_IDS[key]))
    }
  }
  assert.equal(RECIPE_FOOD_IDS['fromage-blanc'],2000001)
})
