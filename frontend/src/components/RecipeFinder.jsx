import RecipePhoto from './RecipePhoto.jsx'
import { useEffect, useRef, useState } from 'react'
import { findRecipes, ingredientName, searchIngredients } from '../dev/recipes.js'
import { recipeMeal } from '../utils/mealNutrition.js'

export default function RecipeFinder({ onAdd, disabled, disabledReason = '', formOpen = false, onShowForm }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState([])
  const [onlyReady, setOnlyReady] = useState(false)
  const [filters, setFilters] = useState({ category: '', vegetarian: false, quick: false })
  const [portions, setPortions] = useState({})
  const search = useRef(null)
  useEffect(() => { search.current?.focus() }, [])
  const ingredients = searchIngredients(query)
  const recipes = findRecipes(selected, onlyReady, filters)
  return <section id="recipe-finder" className="recipe-finder" aria-labelledby="recipe-finder-title">
    <header className="nutrition-heading"><h3 id="recipe-finder-title">Qu’avez-vous dans votre cuisine ?</h3>
      <button type="button" className="profile-cancel-button" disabled={!selected.length} onClick={() => setSelected([])}>Effacer la sélection</button></header>
    {formOpen && <div className="recipe-form-notice">
      <p>Un formulaire de repas est déjà ouvert plus bas dans la page.</p>
      <button className="profile-cancel-button" type="button" onClick={onShowForm}>Continuer le repas en cours</button>
    </div>}
    {disabled && disabledReason && <p className="recipe-selection" role="status">{disabledReason}</p>}
    <label className="profile-field" htmlFor="ingredient-search">Rechercher un ingrédient
      <span className="profile-input-wrap"><input id="ingredient-search" ref={search} type="search" value={query}
        onChange={event => setQuery(event.target.value)} /></span></label>
    <fieldset className="recipe-ingredients"><legend>Ingrédients disponibles</legend>
      {ingredients.length ? ingredients.map(([id, label]) => <label key={id} className="recipe-choice">
        <input type="checkbox" checked={selected.includes(id)} onChange={event => setSelected(previous => event.target.checked ? [...previous, id] : previous.filter(value => value !== id))} />{label}
      </label>) : <p>Aucun ingrédient ne correspond à cette recherche.</p>}
    </fieldset>
    <p className="recipe-selection" role="status">{selected.length ? `Votre sélection : ${selected.map(ingredientName).join(', ')}` : 'Choisissez au moins un ingrédient pour découvrir des recettes.'}</p>
    <label className="recipe-ready-filter"><input type="checkbox" checked={onlyReady} onChange={event => setOnlyReady(event.target.checked)} />Recettes réalisables uniquement</label>
    <div className="recipe-filters"><div className="profile-field"><label htmlFor="recipe-category">Type de recette</label>
      <span className="profile-input-wrap"><select id="recipe-category" value={filters.category} onChange={event => setFilters(previous => ({ ...previous, category: event.target.value }))}>
        <option value="">Tous les types</option><option value="BREAKFAST">Petit-déjeuner</option><option value="MAIN">Plat</option></select></span></div>
      <label className="recipe-ready-filter"><input type="checkbox" checked={filters.vegetarian} onChange={event => setFilters(previous => ({ ...previous, vegetarian: event.target.checked }))} />Végétarien</label>
      <label className="recipe-ready-filter"><input type="checkbox" checked={filters.quick} onChange={event => setFilters(previous => ({ ...previous, quick: event.target.checked }))} />30 minutes maximum</label></div>
    {!!selected.length && <>
      <p className="recipe-selection" role="status">{recipes.length ? `${recipes.length} recette${recipes.length > 1 ? 's' : ''} proposée${recipes.length > 1 ? 's' : ''}` : 'Aucune recette ne correspond. Ajoutez des ingrédients ou désactivez le filtre.'}</p>
      <div className="recipe-grid">{recipes.map(recipe => <article className="recipe-card" key={recipe.id} aria-labelledby={`recipe-${recipe.id}`}>
        <RecipePhoto recipeId={recipe.id} /><header><h4 id={`recipe-${recipe.id}`}>{recipe.name}</h4><span>{recipe.portions} portions · Environ {recipe.minutes} min{recipe.vegetarian ? ' · Végétarien' : ''}</span></header>
        <p className={recipe.missing.length ? 'recipe-missing' : 'recipe-ready'}>{recipe.missing.length
          ? `Il manque ${recipe.missing.length} ingrédient${recipe.missing.length > 1 ? 's' : ''} : ${recipe.missing.map(ingredientName).join(', ')}`
          : 'Réalisable avec votre sélection'}</p>
        <details><summary>Ingrédients et préparation</summary>
          <ul>{recipe.ingredients.map(([id, amount]) => <li key={id}>{ingredientName(id)} : {amount}</li>)}</ul>
          <ol>{recipe.steps.map(step => <li key={step}>{step}</li>)}</ol>
          <p className="recipe-selection">Quantités pour {recipe.portions} portions. Les poids à l’unité seront estimés et ajustables dans le repas.</p>
        </details>
        <label className="profile-field" htmlFor={`portions-${recipe.id}`}>Portions à préparer
          <span className="profile-input-wrap"><input id={`portions-${recipe.id}`} type="number" min="1" max="20" step="1" value={portions[recipe.id] ?? recipe.portions}
            onChange={event => setPortions(previous => ({ ...previous, [recipe.id]: event.target.value }))} /></span></label>
        {(!Number.isInteger(Number(portions[recipe.id] ?? recipe.portions)) || Number(portions[recipe.id] ?? recipe.portions) < 1 || Number(portions[recipe.id] ?? recipe.portions) > 20)
          && <p className="profile-field-error" role="alert">Choisissez entre 1 et 20 portions entières.</p>}
        <button type="button" className="profile-save-button" disabled={disabled || !Number.isInteger(Number(portions[recipe.id] ?? recipe.portions)) || Number(portions[recipe.id] ?? recipe.portions) < 1 || Number(portions[recipe.id] ?? recipe.portions) > 20}
          onClick={() => onAdd(recipeMeal(recipe, Number(portions[recipe.id] ?? recipe.portions)))}>Ajouter à mon journal</button>
      </article>)}</div>
    </>}
  </section>
}
