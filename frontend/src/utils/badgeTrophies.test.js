import test from 'node:test'
import assert from 'node:assert/strict'
import { TROPHIES, unavailableTrophies, newlyUnlocked, trophyProgress, trophyDate } from './badgeTrophies.js'
import { createBadgeDemo, simulateCompletedSession } from '../dev/badgeDemo.js'

test('all three demo thresholds unlock exactly once and preserve acquired dates', () => {
  for (const [start, code] of [[0, 'FIRST_WORKOUT'], [4, 'ON_TRACK'], [9, 'TEN_WORKOUTS']]) {
    const before = createBadgeDemo(start)
    const next = simulateCompletedSession(before, '2026-11-09T12:00:00Z')
    assert.equal(next.completedSessions, start + 1)
    assert.deepEqual(newlyUnlocked(before, next).map(badge => badge.code), [code])
    assert.equal(next.badges.find(badge => badge.code === code).acquiredAt, '2026-11-09T12:00:00Z')
    assert.deepEqual(newlyUnlocked(next, next), [])
    assert.deepEqual(newlyUnlocked(null, next), [])
    assert.deepEqual(newlyUnlocked(unavailableTrophies(), next), [])
    const later = simulateCompletedSession(next, '2026-11-10T12:00:00Z')
    assert.equal(later.badges.find(badge => badge.code === code).acquiredAt, '2026-11-09T12:00:00Z')
    assert.equal(before.completedSessions, start)
  }
})
test('reset recreates the selected baseline with no invented acquisition dates', () => {
  for (const start of [0, 4, 9]) {
    const baseline = createBadgeDemo(start)
    simulateCompletedSession(baseline)
    assert.deepEqual(createBadgeDemo(start), baseline)
    assert.ok(baseline.badges.every(badge => badge.acquiredAt === null))
  }
  assert.throws(() => createBadgeDemo(5))
})
test('unavailable progress stays unknown, and available progress has exact remaining sessions', () => {
  const unavailable = unavailableTrophies()
  assert.equal(unavailable.completedSessions, null)
  assert.equal(trophyProgress(unavailable, TROPHIES[0]), null)
  assert.deepEqual(trophyProgress(createBadgeDemo(4), TROPHIES[1]), { completed: 4, remaining: 1, percent: 80 })
  assert.deepEqual(trophyProgress(simulateCompletedSession(createBadgeDemo(9)), TROPHIES[2]), { completed: 10, remaining: 0, percent: 100 })
  assert.equal(trophyDate(null), null)
  assert.equal(trophyDate('invalid'), null)
  assert.match(trophyDate('2026-11-09T12:00:00Z'), /9 novembre 2026/)
})
