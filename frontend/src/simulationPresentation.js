export const SIMULATION_STATUS_LABELS = {
  IDLE: 'Prête à démarrer',
  RUNNING: 'En cours',
  PAUSED: 'En pause',
  STOPPED: 'Arrêtée',
  COMPLETE: 'Terminée',
}

const OVERVIEW_METRICS = [
  { key: 'sessions', label: 'Séances cumulées', unit: 'séances', eventType: 'WORKOUT_COMPLETED', payloadKey: null },
  { key: 'meals', label: 'Repas enregistrés', unit: 'repas', eventType: 'MEAL_RECORDED', payloadKey: null },
  { key: 'badges', label: 'Badges débloqués', unit: 'badges', eventType: 'BADGE_UNLOCKED', payloadKey: null },
  { key: 'equipment', label: 'Utilisation des machines', unit: 'utilisations', eventType: 'WORKOUT_COMPLETED', payloadKey: 'equipmentUses' },
]

export function overviewCharts(events = []) {
  const days = new Map()
  for (const event of events) {
    if (!days.has(event.date)) days.set(event.date, { sessions: 0, meals: 0, badges: 0, equipment: 0 })
    const values = days.get(event.date)
    if (event.type === 'WORKOUT_COMPLETED') {
      values.sessions += 1
      values.equipment += Number(event.payload?.equipmentUses) || 0
    } else if (event.type === 'MEAL_RECORDED') values.meals += 1
    else if (event.type === 'BADGE_UNLOCKED') values.badges += 1
  }

  const totals = { sessions: 0, meals: 0, badges: 0, equipment: 0 }
  const series = [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, counts]) => {
    for (const key of Object.keys(totals)) totals[key] += counts[key]
    return { date, ...totals }
  })
  return OVERVIEW_METRICS.map(({ key, label, unit }) => ({
    key, label, unit, points: series.map(point => ({ date: point.date, value: point[key] })),
  }))
}

export function scenarioProgress(data) {
  const duration = Number(data?.scenarioDays) || 30
  const start = data?.startDate
  const current = data?.currentDate
  if (!start || !current) return { day: 0, duration, percent: 0 }
  const elapsed = Math.floor((Date.parse(`${current}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1
  const day = Math.max(0, Math.min(duration, elapsed))
  return { day, duration, percent: Math.round(day / duration * 100) }
}
