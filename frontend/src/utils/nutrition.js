export const MEAL_TYPES = [['BREAKFAST', 'Petit-déjeuner'], ['LUNCH', 'Déjeuner'], ['DINNER', 'Dîner'], ['SNACK', 'Collation']]

export function parisToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const part = type => parts.find(value => value.type === type).value
  return `${part('year')}-${part('month')}-${part('day')}`
}
export function validMealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}
export function adjacentMealDate(value, offset) {
  const date=new Date(`${value}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate()+offset)
  return date.toISOString().slice(0,10)
}
export function validateMeal(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Le nom du repas est obligatoire.'
  else if (values.name.trim().length > 120) errors.name = 'Le nom ne doit pas dépasser 120 caractères.'
  if (!MEAL_TYPES.some(([type]) => type === values.type)) errors.type = 'Choisissez un type de repas.'
  if (!validMealDate(values.date)) errors.date = 'Choisissez une date valide.'
  return errors
}
