export const TROPHIES = [
  { code: 'FIRST_WORKOUT', name: 'Premier entraînement', threshold: 1, subtitle: 'Le premier pas compte.' },
  { code: 'ON_TRACK', name: 'En bonne voie', threshold: 5, subtitle: 'La régularité prend forme.' },
  { code: 'TEN_WORKOUTS', name: 'Cap des 10', threshold: 10, subtitle: 'Un cap. Une nouvelle ambition.' },
]
export function unavailableTrophies() {
  return { completionAvailable: false, completedSessions: null, badges: TROPHIES.map(badge => ({ ...badge, unlocked: false, acquiredAt: null })) }
}
export function newlyUnlocked(previous, next) {
  if (!previous?.completionAvailable || !next.completionAvailable) return []
  const acquired = new Set(previous.badges.filter(badge => badge.unlocked).map(badge => badge.code))
  return next.badges.filter(badge => badge.unlocked && !acquired.has(badge.code))
}
export function trophyProgress(data, badge) {
  if (!data.completionAvailable || !Number.isFinite(data.completedSessions) || data.completedSessions < 0) return null
  const completed = Math.min(data.completedSessions, badge.threshold)
  return { completed, remaining: Math.max(0, badge.threshold - completed), percent: completed * 100 / badge.threshold }
}
export function trophyDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return null
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' }).format(new Date(value))
}
