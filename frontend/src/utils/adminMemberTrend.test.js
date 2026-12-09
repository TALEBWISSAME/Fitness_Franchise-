import test from 'node:test'
import assert from 'node:assert/strict'
import { memberTrendModel, MEMBER_TREND_PERIODS, formatMemberTrendDate } from './adminMemberTrend.js'

test('missing and empty statistics stay unavailable rather than becoming zero', () => {
  for (const series of [null, undefined, [], {}, '']) assert.equal(memberTrendModel(series), null)
})

test('invalid statistics are not plotted or silently repaired', () => {
  for (const row of [{ date: '2026-02-30', count: 1 }, { date: 'invalid', count: 1 },
    { date: '2026-01-01', count: -1 }, { date: '2026-01-01', count: '4' },
    { date: '2026-01-01', count: 1.5 }, { date: '2026-01-01', count: null }]) {
    assert.equal(memberTrendModel([row]), null)
  }
  assert.equal(memberTrendModel([{ date: '2026-01-01', count: 1 }, { date: '2026-01-01', count: 2 }]), null)
})

test('real zeros remain data and a single point does not invent a trend', () => {
  const model = memberTrendModel([{ date: '2026-01-01', count: 0 }])
  assert.equal(model.points.length, 1)
  assert.equal(model.points[0].count, 0)
  assert.equal(model.points[0].x, 50)
  assert.equal(model.points[0].y, 100)
})

test('dates are sorted without mutation, time gaps and exact counts are preserved', () => {
  const rows = [{ date: '2026-01-05', count: 8 }, { date: '2026-01-01', count: 0 }, { date: '2026-01-02', count: 2 }]
  const original = structuredClone(rows)
  const model = memberTrendModel(rows)
  assert.deepEqual(model.points.map(point => point.x), [0, 25, 100])
  assert.deepEqual(model.points.map(point => point.count), [0, 2, 8])
  assert.deepEqual(rows, original)
  assert.equal(model.ticks[0], 8)
})

test('period filters match the requested periods and date labels include the year', () => {
  assert.deepEqual(MEMBER_TREND_PERIODS.map(([, label]) => label), ['7 jours', '30 jours', '90 jours', '1 an'])
  assert.match(formatMemberTrendDate('2026-01-01'), /2026/)
})
