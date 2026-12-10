import { TROPHIES } from '../utils/badgeTrophies.js'

export function createBadgeDemo(count = 0) {
  if (![0, 4, 9].includes(count)) throw new Error('Unsupported demo scenario')
  return { completionAvailable: true, completedSessions: count,
    badges: TROPHIES.map(badge => ({ ...badge, unlocked: count >= badge.threshold, acquiredAt: null })) }
}
export function simulateCompletedSession(previous, now = new Date().toISOString()) {
  const count = previous.completedSessions + 1
  return { ...previous, completedSessions: count, badges: previous.badges.map(badge =>
    !badge.unlocked && count >= badge.threshold ? { ...badge, unlocked: true, acquiredAt: now } : badge) }
}
