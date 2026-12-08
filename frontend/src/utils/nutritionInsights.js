import { NUTRIENTS } from './mealNutrition.js'

export function validateNutritionGoals(values) {
  return Object.fromEntries(NUTRIENTS.filter(([key]) => {
    const raw = values[key]
    if (raw === '' || raw == null) return false
    const value = Number(raw)
    return !Number.isFinite(value) || value <= 0 || value > 100000 || Math.abs(value * 100 - Math.round(value * 100)) > 1e-7
  }).map(([key]) => [key, 'Saisissez une valeur positive, jusqu’à 100 000, avec 2 décimales maximum.']))
}

export function goalsPayload(values) {
  return Object.fromEntries(NUTRIENTS.map(([key]) => [key, values[key] === '' || values[key] == null ? null : Number(values[key])]))
}

export function historyGeometry(days, nutrient) {
  const maximum = Math.max(1, ...days.map(day => day.totals[nutrient].value ?? 0))
  return days.map((day, index) => ({ ...day, x: 38 + index * 64, height: day.totals[nutrient].value == null ? null : Number(day.totals[nutrient].value) / maximum * 120 }))
}
