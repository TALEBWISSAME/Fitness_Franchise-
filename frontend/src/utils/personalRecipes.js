import { mealPayload, validateFoods, nutritionTotals } from './mealNutrition.js'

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

export function validateRecipe(form) {
  const errors = validateFoods({ ...form, consumedPortions: form.portions })
  if (!form.name.trim() || form.name.trim().length > 120) errors.name = 'Indiquez un nom de 1 à 120 caractères.'
  if (!form.foods.length) errors.foods = 'Ajoutez au moins un aliment du catalogue.'
  if (form.instructions.length > 3000) errors.instructions = '3000 caractères maximum.'
  return errors
}
export function recipePayload(form) {
  const payload = mealPayload(form)
  return { name: payload.name, portions: payload.portions, foods: payload.foods, instructions: form.instructions.trim() }
}
export function personalRecipeMeal(recipe) {
  return { name: recipe.name, portions: recipe.portions, consumedPortions: Math.min(1, Number(recipe.portions)),
    recipeId: `personal-${recipe.id}`, foods: recipe.foods.map(food => ({ ...food })) }
}
