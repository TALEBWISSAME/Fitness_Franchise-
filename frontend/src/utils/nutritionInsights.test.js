import test from 'node:test'
import assert from 'node:assert/strict'
import { goalsPayload, historyGeometry, validateNutritionGoals } from './nutritionInsights.js'

test('optional personal goals preserve nulls and reject invalid or excessive precision', () => {
  assert.deepEqual(goalsPayload({ calories: '2000', protein: '', carbs: null, fat: '65.5' }), { calories: 2000, protein: null, carbs: null, fat: 65.5 })
  assert.deepEqual(validateNutritionGoals({ calories: '2000', fat: '65.5' }), {})
  for (const value of ['0', '-1', 'Infinity', '1.001', '100001', 'abc']) assert.ok(validateNutritionGoals({ calories: value }).calories)
})

test('history geometry keeps missing dates unknown and genuine zero represented', () => {
  const result = historyGeometry([null, 0, 800].map(value => ({ totals: { calories: { value, partial: false } } })), 'calories')
  assert.equal(result[0].height, null)
  assert.equal(result[1].height, 0)
  assert.equal(result[2].height, 120)
})
