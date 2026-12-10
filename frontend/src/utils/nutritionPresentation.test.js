import test from 'node:test'
import assert from 'node:assert/strict'
import { macroEnergy, scaledIngredientAmount } from './nutritionPresentation.js'

test('energy percentages use 4/4/9 without altering entered grams', () => {
  const values = { protein: 100, carbs: 200, fat: 40 }
  const result = macroEnergy(values)
  assert.equal(result.total, 1560)
  assert.ok(Math.abs(result.protein + result.carbs + result.fat - 100) < 1e-10)
  assert.equal(result.fat, 360 / 1560 * 100)
  assert.deepEqual(values, { protein: 100, carbs: 200, fat: 40 })
})
test('missing macros never create a complete distribution; real zero is preserved', () => {
  for (const protein of [null, undefined, '', NaN, -1]) assert.equal(macroEnergy({ protein, carbs: 100, fat: 20 }).complete, false)
  assert.deepEqual(macroEnergy({ protein: 0, carbs: 0, fat: 0 }), { complete: false, completeValues: true, total: 0, protein: 0, carbs: 0, fat: 0 })
  assert.equal(macroEnergy({ protein: 0, carbs: 100, fat: 0 }).carbs, 100)
})
test('recipe ingredients scale grams, millilitres and units including half units', () => {
  assert.equal(scaledIngredientAmount('140 g cru', .5), '70 g cru')
  assert.equal(scaledIngredientAmount('150 ml', 2), '300 ml')
  assert.equal(scaledIngredientAmount('½', 2), '1')
  assert.equal(scaledIngredientAmount('2', .25), '0,5')
  assert.equal(scaledIngredientAmount('au choix', 2), 'au choix')
})
