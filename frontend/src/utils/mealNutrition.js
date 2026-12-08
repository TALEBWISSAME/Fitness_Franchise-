import { MEAL_TYPES } from './nutrition.js'
import { ingredientName, RECIPE_FOOD_IDS } from '../dev/recipes.js'

export const NUTRIENTS = [['calories', 'Calories', 'kcal'], ['protein', 'Protéines', 'g'], ['carbs', 'Glucides', 'g'], ['fat', 'Lipides', 'g']]
export function emptyFood() { return { name: '', foodId: null, grams: '', calories: null, protein: null, carbs: null, fat: null } }
export function catalogFood(entry, grams = '') {
  return { foodId: entry.id, name: `${entry.name}${entry.state ? ` (${entry.state})` : ''}`, grams,
    ...Object.fromEntries(NUTRIENTS.map(([key]) => [key, entry[key]])), source: entry.source, sourceUrl: entry.sourceUrl }
}
const numeric = value => value !== '' && value != null && Number.isFinite(Number(value)) ? Number(value) : null
export function nutritionTotals(foods) {
  return Object.fromEntries(NUTRIENTS.map(([key]) => {
    let total = 0, known = 0
    for (const food of foods) {
      const grams = numeric(food.grams), per100 = numeric(food[key])
      if (grams > 0 && per100 !== null && per100 >= 0) { total += grams * per100 / 100; known++ }
    }
    return [key, { value: known ? total : null, partial: known > 0 && known < foods.length }]
  }))
}
export function dayTotals(meals) {
  if (!meals.length) return Object.fromEntries(NUTRIENTS.map(([key]) => [key, { value: 0, partial: false }]))
  const totals=meals.map(meal => meal.totals ?? consumedTotals(meal.foods ?? [],meal.portions ?? 1,meal.consumedPortions ?? meal.portions ?? 1))
  return Object.fromEntries(NUTRIENTS.map(([key]) => {
    const known=totals.filter(total => total[key].value != null)
    return [key,{value:known.length ? known.reduce((sum,total)=>sum+total[key].value,0) : null,
      partial:known.length>0 && (known.length<totals.length || known.some(total=>total[key].partial))}]
  }))
}
export function consumedTotals(foods,prepared,consumed) {
  const ratio=Number(prepared)>0 && Number(consumed)>0 && Number(consumed)<=Number(prepared) ? Number(consumed)/Number(prepared) : null
  return Object.fromEntries(Object.entries(nutritionTotals(foods)).map(([key,metric])=>[key,{...metric,value:metric.value==null || ratio==null ? null : metric.value*ratio}]))
}
export function mealsWithoutNutrition(meals) {
  return meals.filter(meal=>NUTRIENTS.every(([key])=>(meal.totals ?? nutritionTotals(meal.foods ?? []))[key].value==null)).length
}
export function validateFoods(form) {
  const errors = {}
  const portions = numeric(form.portions)
  if (!(portions > 0 && portions <= 20) || Math.abs(portions * 100 - Math.round(portions * 100)) > 1e-7) errors.portions = 'Choisissez entre 0,01 et 20 portions (2 décimales maximum).'
  const consumed=numeric(form.consumedPortions ?? form.portions)
  if(!(consumed>0 && consumed<=portions) || Math.abs(consumed*100-Math.round(consumed*100))>1e-7) errors.consumedPortions='Indiquez une quantité positive, inférieure ou égale aux portions préparées (2 décimales maximum).'
  if (form.foods.length > 50) errors.foods = '50 aliments maximum par repas.'
  form.foods.forEach((food, index) => {
    if (!food.foodId && !food.snapshotId) errors[`food-${index}-foodId`] = 'Choisissez un aliment du catalogue.'
    for (const key of ['grams']) {
      if (key !== 'grams' && (food[key] === '' || food[key] == null)) continue
      const value = numeric(food[key])
      if (value === null || value < 0 || (key === 'grams' && value === 0) || value > 100000 || Math.abs(value * 100 - Math.round(value * 100)) > 1e-7) {
        errors[`food-${index}-${key}`] = key === 'grams' ? 'Quantité positive, jusqu’à 100 000 g, 2 décimales maximum.' : 'Valeur de 0 à 100 000, 2 décimales maximum.'
      }
    }
  })
  return errors
}
export function mealPayload(form) {
  return { recipeId: form.recipeId ?? null, name: form.name.trim(), type: form.type, date: form.date, portions: Number(form.portions), consumedPortions: Number(form.consumedPortions ?? form.portions),
    foods: form.foods.map(food => ({ foodId: food.foodId ?? null, snapshotId: food.snapshotId ?? null, grams: Number(food.grams) })) }
}
export function scaleFoods(foods, factor) { return foods.map(food => ({ ...food, grams: food.grams === '' ? '' : Math.round(Number(food.grams) * factor * 100) / 100 })) }
export function recipeMeal(recipe, portions) {
  const unitGrams = { courgette: 200, tomate: 120, oeuf: 50, concombre: 300, banane: 120 }
  const foods = recipe.ingredients.map(([id, amount]) => {
    const count = amount === '½' ? 0.5 : parseFloat(amount)
    const grams = /g|ml/.test(amount) ? count : count * unitGrams[id]
    return { ...emptyFood(), foodId: RECIPE_FOOD_IDS[id] ?? null, recipeKey: id, name: ingredientName(id) + (id === 'riz' ? ' (cru)' : id === 'pates' ? ' (crues)' : id === 'pois-chiches' ? ' (cuits)' : ''), grams }
  })
  return { recipeId: recipe.id, name: recipe.name, portions, consumedPortions: 1, foods: scaleFoods(foods, portions / recipe.portions),
    type: recipe.mealType ?? (MEAL_TYPES.some(([type]) => type === recipe.category) ? recipe.category : recipe.category === 'DRINK' ? 'SNACK' : 'LUNCH'), ...(recipe.nutritionNote ? { nutritionNote: recipe.nutritionNote } : {}) }
}
