export const MEMBER_TREND_PERIODS = [
  ['7', '7 jours'], ['30', '30 jours'], ['90', '90 jours'], ['365', '1 an'],
]

export function memberTrendModel(series) {
  if (!Array.isArray(series) || series.length === 0) return null
  const rows = series.map(row => ({ ...row, time: Date.parse(`${row.date}T00:00:00Z`) }))
  if (rows.some(row => !/^\d{4}-\d{2}-\d{2}$/.test(row.date)
    || !Number.isFinite(row.time) || new Date(row.time).toISOString().slice(0, 10) !== row.date
    || !Number.isSafeInteger(row.count) || row.count < 0)) return null
  rows.sort((a, b) => a.time - b.time)
  if (new Set(rows.map(row => row.date)).size !== rows.length) return null
  const step = Math.max(1, Math.ceil(Math.max(...rows.map(row => row.count)) / 4))
  const maximum = step * 4
  const first = rows[0].time
  const span = rows.at(-1).time - first
  return {
    ticks: [maximum, step * 3, step * 2, step, 0],
    points: rows.map(row => ({ ...row, x: span ? (row.time - first) / span * 100 : 50,
      y: 100 - row.count / maximum * 100 })),
  }
}

export function formatMemberTrendDate(date) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
}
