import test from 'node:test'
import assert from 'node:assert/strict'
import { mealCategoryPhoto, recipePhotoSources } from './recipePhotoSources.js'

const recipes = [{ id: 'oats', photoFile: 'oats.webp' }]

test('meal history prefers an uploaded photo, then the recipe photo, then its category image', () => {
  assert.deepEqual(recipePhotoSources(recipes, 'oats', '/api/photo/1', '/images/nutrition/breakfast-banner.webp'), [
    '/api/photo/1', '/images/recipes/oats.webp', '/images/nutrition/breakfast-banner.webp',
  ])
})

test('meal history uses category imagery when no recipe photo is mapped', () => {
  assert.deepEqual(recipePhotoSources(recipes, 'unknown', undefined, mealCategoryPhoto('DINNER')), [
    '/images/nutrition/dinner-banner.webp',
  ])
})

test('meal category fallbacks cover journal categories and map drinks to snacks', () => {
  assert.equal(mealCategoryPhoto('BREAKFAST'), '/images/nutrition/breakfast-banner.webp')
  assert.equal(mealCategoryPhoto('LUNCH'), '/images/nutrition/lunch-banner.webp')
  assert.equal(mealCategoryPhoto('DINNER'), '/images/nutrition/dinner-banner.webp')
  assert.equal(mealCategoryPhoto('SNACK'), '/images/nutrition/snack-banner.webp')
  assert.equal(mealCategoryPhoto('DRINK'), '/images/nutrition/snack-banner.webp')
  assert.equal(mealCategoryPhoto('OTHER'), null)
})
