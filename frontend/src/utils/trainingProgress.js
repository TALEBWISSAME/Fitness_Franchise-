export const exerciseKey = name => name.trim().toLocaleLowerCase('fr-FR').replace(/\s+/g, ' ')

export function performancePoints(programs, name) {
  return programs.flatMap(p => p.exercises.filter(e => exerciseKey(e.name) === exerciseKey(name) && e.result?.completed)
    .map(e => ({ id: e.id, date: e.result.performedDate, weight: Number(e.result.weightKg),
      volume: e.result.sets * e.result.repetitions * Number(e.result.weightKg) })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
}

export function exerciseNames(programs) {
  return [...new Map(programs.flatMap(p => p.exercises.map(e => [exerciseKey(e.name), e.name.trim()]))).values()]
    .sort((a, b) => a.localeCompare(b, 'fr'))
}

export function monthCells(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return []
  const [year, number] = month.split('-').map(Number)
  const offset = (new Date(year, number - 1, 1).getDay() + 6) % 7
  return [...Array(offset).fill(null), ...Array.from({ length: new Date(year, number, 0).getDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)]
}

export function todayParis() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date())
}
export const dateLabel = date => new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR')

export function completion(programs) {
  const exercises = programs.flatMap(p => p.exercises)
  const done = exercises.filter(e => e.result?.completed).length
  return { done, total: exercises.length, percent: exercises.length ? Math.round(done * 100 / exercises.length) : 0 }
}

// Never combine two people's results into a single comparison series.
export function averageProgress(programs) {
  const byMember = Map.groupBy(programs, p => p.memberId)
  const changes = [...byMember.values()].flatMap(list => exerciseNames(list).flatMap(name => {
    const points = performancePoints(list, name)
    if (points.length < 2 || points[0].weight <= 0) return []
    return [(points.at(-1).weight - points[0].weight) * 100 / points[0].weight]
  }))
  return changes.length ? changes.reduce((sum, n) => sum + n, 0) / changes.length : null
}

export function shiftMonth(month, delta) {
  const [year, number] = month.split('-').map(Number)
  const next = new Date(year, number - 1 + delta, 1)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`
}
