import test from 'node:test'
import assert from 'node:assert/strict'
import { sessionDistributionModel } from './adminSessionDistribution.js'

test('rejects invalid counts, categories, duplicates and overflowing totals', () => {
  for (const rows of [null, {}, [{ category: 'Cardio', count: -1 }],
    [{ category: 'Cardio', count: '3' }], [{ category: '', count: 3 }],
    [{ category: 'Cardio', count: 2 }, { category: 'Cardio', count: 3 }],
    [{ category: 'Cardio', count: Number.MAX_SAFE_INTEGER }, { category: 'Non classées', count: 1 }]]) {
    assert.equal(sessionDistributionModel(rows), null)
  }
})

test('an empty database produces a zero total without any segments', () => {
  assert.deepEqual(sessionDistributionModel([]), { total: 0, segments: [] })
})

test('donut retains the categories and exact counts from the API', () => {
  const rows = [{ category: 'Cardio', count: 6 }, { category: 'Musculation', count: 3 }, { category: 'Non classées', count: 1 }]
  const model = sessionDistributionModel(rows)
  assert.equal(model.total, 10)
  assert.deepEqual(model.segments.map(({ category, count }) => ({ category, count })), rows)
  assert.deepEqual(model.segments.map(segment => segment.fraction), [.6, .3, .1])
  assert.equal(model.segments[1].offset, .6)
  assert.ok(Math.abs(model.segments.reduce((sum, segment) => sum + segment.fraction, 0) - 1) < 1e-12)
})

test('one populated category fills the donut', () => {
  assert.equal(sessionDistributionModel([{ category: 'Cardio', count: 4 }]).segments[0].fraction, 1)
})

