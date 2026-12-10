import { mealPayload, validateFoods, nutritionTotals } from './mealNutrition.js'
import { MEAL_TYPES } from './nutrition.js'

export function validateRecipePhoto(file) {
  if (!file) return null
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'Choisissez une photo au format JPG ou PNG.'
  if (!file.size || file.size > 5 * 1024 * 1024) return 'Choisissez une photo de 5 Mo maximum, non vide.'
  return null
}

export function recipePerPortion(foods, portions) {
  return Object.fromEntries(Object.entries(nutritionTotals(foods)).map(([key, metric]) => [key,
    { ...metric, value: metric.value == null || !(Number(portions) > 0) ? null : metric.value / Number(portions) }]))
}

export const RECIPE_CATEGORIES = MEAL_TYPES

export function validateRecipe(form) {
  const errors = validateFoods({ ...form, consumedPortions: form.portions })
  if (!form.name.trim() || form.name.trim().length > 120) errors.name = 'Indiquez un nom de 1 à 120 caractères.'
  if (!form.foods.length) errors.foods = 'Ajoutez au moins un aliment du catalogue.'
  if ((form.instructions ?? '').length > 3000) errors.instructions = '3000 caractères maximum.'
  if ((form.description ?? '').length > 500) errors.description = '500 caractères maximum.'
  if (form.category && !RECIPE_CATEGORIES.some(([key]) => key === form.category)) errors.category = 'Choisissez une catégorie proposée.'
  if (form.minutes !== '' && form.minutes != null && (!Number.isInteger(Number(form.minutes)) || Number(form.minutes) < 1 || Number(form.minutes) > 1440)) errors.minutes = 'Indiquez de 1 à 1 440 minutes entières.'
  return errors
}
export function recipePayload(form) {
  const payload = mealPayload(form)
  return { name: payload.name, portions: payload.portions, foods: payload.foods, instructions: (form.instructions ?? '').trim(),
    description: form.description?.trim() || null, category: form.category || null, minutes: form.minutes === '' || form.minutes == null ? null : Number(form.minutes) }
}
export function personalRecipeMeal(recipe) {
  return { name: recipe.name, portions: recipe.portions, consumedPortions: Math.min(1, Number(recipe.portions)),
    recipeId: `personal-${recipe.id}`, foods: recipe.foods.map(food => ({ ...food })) }
}
