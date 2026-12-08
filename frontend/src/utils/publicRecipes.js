import { recipeMeal, catalogFood, consumedTotals } from './mealNutrition.js'

export function resolvedRecipeMeal(recipe, portions, catalog) {
  const meal = recipeMeal(recipe, portions)
  return { ...meal, foods: meal.foods.map(food => {
    const reference = catalog.find(entry => entry.id === food.foodId)
    return reference ? { ...catalogFood(reference, food.grams), recipeKey: food.recipeKey } : food
  }) }
}
export function recipePortionTotals(recipe, catalog) {
  return consumedTotals(resolvedRecipeMeal(recipe, recipe.portions, catalog).foods, recipe.portions, 1)
}
