const mealCategoryPhotos = {
  BREAKFAST: 'breakfast',
  LUNCH: 'lunch',
  DINNER: 'dinner',
  SNACK: 'snack',
  DRINK: 'snack',
}

export function mealCategoryPhoto(type) {
  const photo = mealCategoryPhotos[String(type || '').toUpperCase()]
  return photo ? `/images/nutrition/${photo}-banner.webp` : null
}

export function recipePhotoSources(recipes, recipeId, uploadedSrc, fallbackSrc) {
  const recipe = recipes.find(item => item.id === recipeId)
  const sources = [uploadedSrc, recipe?.photoFile && `/images/recipes/${recipe.photoFile}`, fallbackSrc]
    .filter(source => typeof source === 'string' && source.trim())
  return [...new Set(sources)]
}
