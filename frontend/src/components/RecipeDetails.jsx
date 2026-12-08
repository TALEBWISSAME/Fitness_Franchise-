import { useEffect, useId, useRef, useState } from 'react'
import { NutritionRing } from './NutritionVisuals.jsx'
import { scaledIngredientAmount } from '../utils/nutritionPresentation.js'
import RecipePhoto from './RecipePhoto.jsx'
import { nutritionTotals } from '../utils/mealNutrition.js'
import { NutritionValues } from './MealFoods.jsx'
import { ingredientName, RECIPE_CATEGORIES } from '../dev/recipes.js'
import { resolvedRecipeMeal, recipePortionTotals } from '../utils/publicRecipes.js'

export default function RecipeDetails({ recipe, catalog, onClose, onAdd, disabled, favorite, favoriteDisabled, onFavorite }) {
  const dialog = useRef(null)
  const id = useId()
  const [checked, setChecked] = useState([])
  const [completed, setCompleted] = useState([])
  const [portions, setPortions] = useState(String(recipe.portions))
  const valid = Number.isInteger(Number(portions)) && Number(portions) >= 1 && Number(portions) <= 20
  useEffect(() => {
    const element = dialog.current
    const opener = document.activeElement
    element.showModal()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  return <dialog ref={dialog} className="nutrition-recipe-dialog" aria-labelledby={`${id}-title`} onCancel={event => { event.preventDefault(); onClose() }}>
    <header className="recipe-detail-toolbar"><span>Fiche recette</span><button type="button" className="profile-cancel-button" onClick={onClose} aria-label="Fermer la fiche recette">Fermer ×</button></header>
    <div className="recipe-detail-hero"><RecipePhoto recipeId={recipe.id} /><div className="recipe-detail-hero-title"><p className="nutrition-kicker">À PRÉPARER CHEZ VOUS</p><h2>{recipe.name}</h2><p>{recipe.minutes} min · {recipe.portions} portion(s) dans la recette originale</p></div></div>
    <div className="recipe-detail-body"><header><p className="recipe-detail-category">{RECIPE_CATEGORIES.find(([key]) => key === recipe.category)?.[1]} · {recipe.minutes} min · {recipe.portions} portion(s)</p>
      <h3 id={`${id}-title`}>{recipe.name}</h3><p className="nutrition-empty">Une recette à préparer chez vous. Les quantités ci-dessous suivent les portions à préparer sélectionnées.</p></header>
      <label className="profile-field" htmlFor={`${id}-portions`}>Portions à préparer<span className="profile-input-wrap"><input id={`${id}-portions`} type="number" min="1" max="20" step="1" value={portions} onChange={event => setPortions(event.target.value)} aria-invalid={!valid} aria-describedby={!valid ? `${id}-error` : undefined} /></span></label>
      {!valid && <p id={`${id}-error`} className="profile-field-error" role="alert">Choisissez entre 1 et 20 portions entières.</p>}
      <section className="recipe-detail-nutrition" aria-label="Valeurs par portion"><h4>Valeurs par portion</h4><NutritionRing value={recipePortionTotals(recipe, catalog).calories.value} partial={recipePortionTotals(recipe, catalog).calories.partial} label="Calories par portion" /><NutritionValues totals={recipePortionTotals(recipe, catalog)} title={`Valeurs par portion de ${recipe.name}`} /><h4 className="recipe-detail-total-heading">Plat pour {valid ? portions : '—'} portion(s)</h4><NutritionValues totals={valid ? nutritionTotals(resolvedRecipeMeal(recipe, Number(portions), catalog).foods) : nutritionTotals([])} title="Total de la recette à préparer" /></section>
      {recipe.nutritionNote && <p className="nutrition-empty" role="note">{recipe.nutritionNote}</p>}
      <section className="recipe-detail-ingredient-panel"><h4>Ingrédients pour {valid ? portions : '—'} portion(s)</h4><p className="nutrition-empty">{checked.length} / {recipe.ingredients.length} ingrédients préparés</p><ul className="recipe-detail-ingredients">{recipe.ingredients.map(([key, amount]) => <li key={key}><label><input type="checkbox" checked={checked.includes(key)} onChange={event => setChecked(previous => event.target.checked ? [...previous, key] : previous.filter(value => value !== key))} />{ingredientName(key)}</label><strong>{valid ? scaledIngredientAmount(amount, Number(portions) / recipe.portions) : amount}</strong></li>)}</ul></section>
      <section className="recipe-detail-step-panel"><h4>Préparation</h4><p className="nutrition-empty" role="status">{completed.length} / {recipe.steps.length} étapes terminées</p><ol className="recipe-detail-steps">{recipe.steps.map(step => <li key={step}><label><input type="checkbox" checked={completed.includes(step)} onChange={event => setCompleted(previous => event.target.checked ? [...previous, step] : previous.filter(value => value !== step))} /><span>{step}</span></label></li>)}</ol></section>
      <p className="nutrition-empty">Les références du catalogue et les valeurs manquantes sont consultables dans le formulaire du repas. Les valeurs sont calculées sur les ingrédients pesés avant préparation, sans estimation du rendement de cuisson.</p>
      <div className="nutrition-actions"><button type="button" className="profile-save-button" disabled={disabled || !valid} onClick={() => { onClose(); onAdd(resolvedRecipeMeal(recipe, Number(portions), catalog)) }}>Ajouter à mon journal</button>
        <button type="button" className="profile-cancel-button" aria-pressed={favorite} disabled={favoriteDisabled} onClick={onFavorite}>{favorite ? '♥ Retirer des favoris' : '♡ Ajouter aux favoris'}</button></div>
    </div>
  </dialog>
}
