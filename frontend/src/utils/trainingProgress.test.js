import test from 'node:test'
import assert from 'node:assert/strict'
import { averageProgress, completion, exerciseNames, monthCells, performancePoints, shiftMonth } from './trainingProgress.js'

test('calendar uses Monday first, leap years and rejects invalid months', () => {
  const feb = monthCells('2028-02')
  assert.equal(feb[0], null)
  assert.equal(feb[1], '2028-02-01')
  assert.equal(feb.at(-1), '2028-02-29')
  assert.equal(monthCells('2026-06')[0], '2026-06-01')
  assert.deepEqual(monthCells(''), [])
  assert.deepEqual(monthCells('2026-13'), [])
})

test('progress excludes unfinished and unrelated exercises, ordered by actual date', () => {
  const ex = (id, name, date, weight, completed = true) => ({ id, name,
    result: { performedDate: date, weightKg: weight, sets: 3, repetitions: 10, completed } })
  const programs = [{ exercises: [ex(4, 'Squat', '2026-11-15', 25), ex(1, ' squat ', '2026-11-08', 20),
    ex(3, 'Squat', '2026-11-01', 100, false), ex(2, 'Presse', '2026-11-05', 50), { id: 5, name: 'Squat', result: null }] }]
  assert.deepEqual(performancePoints(programs, 'Squat'), [
    { id: 1, date: '2026-11-08', weight: 20, volume: 600 },
    { id: 4, date: '2026-11-15', weight: 25, volume: 750 },
  ])
  assert.deepEqual(exerciseNames(programs), ['Presse', 'Squat'])
  assert.deepEqual(performancePoints([], 'Squat'), [])
})

test('zero weight and same-day exercises are retained deterministically', () => {
  const exercise = id => ({ id, name: 'Pompes', result: { completed: true, performedDate: '2026-11-10', sets: 3, repetitions: 10, weightKg: 0 } })
  assert.deepEqual(performancePoints([{ exercises: [exercise(2), exercise(1)] }], 'pompes').map(p => [p.id, p.volume]), [[1, 0], [2, 0]])
})

test('completion handles empty programs and partial results', () => {
  assert.deepEqual(completion([]), { done: 0, total: 0, percent: 0 })
  assert.deepEqual(completion([{ exercises: [{ result: { completed: true } }, { result: null }, { result: { completed: false } }] }]), { done: 1, total: 3, percent: 33 })
})

test('average progress keeps members separate and excludes zero baselines', () => {
  const program = (id, memberId, weight, date) => ({ memberId, exercises: [{ id, name: 'Squat', result: { completed: true, weightKg: weight, sets: 3, repetitions: 10, performedDate: date } }] })
  assert.equal(averageProgress([program(1, 1, 20, '2026-11-01'), program(2, 2, 80, '2026-11-08')]), null)
  assert.equal(averageProgress([program(1, 1, 20, '2026-11-01'), program(2, 1, 25, '2026-11-08'), program(3, 2, 80, '2026-11-01'), program(4, 2, 88, '2026-11-08')]), 17.5)
  assert.equal(averageProgress([program(1, 1, 0, '2026-11-01'), program(2, 1, 10, '2026-11-08')]), null)
})

test('calendar navigation crosses year boundaries', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01')
  assert.equal(shiftMonth('2026-01', -1), '2025-12')
})
