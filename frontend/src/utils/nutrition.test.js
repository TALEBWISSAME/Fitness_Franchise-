import test from 'node:test'
import assert from 'node:assert/strict'
import { parisToday, validMealDate, validateMeal, adjacentMealDate } from './nutrition.js'

test('today uses the Paris calendar across midnight and daylight saving', () => {
  assert.equal(parisToday(new Date('2026-11-08T23:30:00Z')), '2026-11-09')
  assert.equal(parisToday(new Date('2026-07-01T22:30:00Z')), '2026-07-02')
})
test('journal shortcuts cross month and year boundaries', () => {
  assert.equal(adjacentMealDate('2026-01-01',-1),'2025-12-31')
  assert.equal(adjacentMealDate('2026-02-28',1),'2026-03-01')
})
test('meal validation requires a name, known type and real calendar date', () => {
  assert.equal(validMealDate('2026-02-30'), false)
  assert.equal(validMealDate('2024-02-29'), true)
  assert.equal(Object.keys(validateMeal({ name:' ', type:'unknown', date:'' })).length, 3)
  assert.ok(validateMeal({ name:'x'.repeat(121), type:'SNACK', date:'2026-11-08' }).name)
  assert.deepEqual(validateMeal({ name:'Repas fictif', type:'LUNCH', date:'2026-11-08' }), {})
})
