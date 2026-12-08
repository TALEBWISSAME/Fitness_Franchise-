import { SiteArrow } from './PublicSiteChrome.jsx'
import { NutritionIcon } from './NutritionVisuals.jsx'
import { useId, useRef, useState } from 'react'
import RecipePhoto from './RecipePhoto.jsx'
import RecipeDetails from './RecipeDetails.jsx'
import { resolvedRecipeMeal, recipePortionTotals } from '../utils/publicRecipes.js'
import { RECIPES, RECIPE_CATEGORIES, findRecipes, filterRecipeLibrary, ingredientName, searchIngredients } from '../dev/recipes.js'
import useNutritionFavorites from '../hooks/useNutritionFavorites.js'
import './RecipeLibrary.css'
import './RecipeFilters.css'

const CATEGORY_PHOTOS = { '': 'salade-quinoa.webp', BREAKFAST: 'pancakes-avoine.webp', LUNCH: 'poulet-riz-courgette.webp', DINNER: 'saumon-legumes.webp', SNACK: 'energy-balls.webp', DRINK: 'smoothie-fraise.webp' }
function RecipeFilterIcon({ name, className = '' }) {
  const paths = {
    search: 'm16 16 5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    favorite: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
    vegetarian: 'M20 3C10 2 3 6 4 14c1 6 10 8 14 2 2-3 2-8 2-13ZM4 21l11-12',
    quick: 'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    check: 'm5 12 4 4L19 6',
    chevron: 'm6 9 6 6 6-6',
  }
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
export default function RecipeFinder({ onAdd, disabled, disabledReason = '', formOpen = false, onShowForm, catalog = [] }) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [ingredientQuery, setIngredientQuery] = useState('')
  const [selected, setSelected] = useState([])
  const [onlyReady, setOnlyReady] = useState(false)
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [filters, setFilters] = useState({ category: '', vegetarian: false, quick: false })
  const [portions, setPortions] = useState({})
  const [detail, setDetail] = useState(null)
  const library = useRef(null)
  const favorites = useNutritionFavorites()
  const ingredients = searchIngredients(ingredientQuery)
  const search = { ...filters, query }
  const recipes = (selected.length ? findRecipes(selected, onlyReady, search) : onlyReady ? [] : filterRecipeLibrary(search))
    .filter(recipe => !onlyFavorites || favorites.favorites.includes(recipe.id))
  return <section ref={library} id="recipe-finder" className="recipe-finder recipe-library" aria-labelledby={`${id}-title`}>
    <header className="nutrition-heading"><div><h3 id={`${id}-title`}>Bibliothèque de recettes</h3><p className="nutrition-empty">{RECIPES.length} idées pour cuisiner, avec des portions et des ingrédients ajustables.</p></div></header>
    {formOpen && <div className="recipe-form-notice"><p>Un formulaire de repas est déjà ouvert dans le journal.</p><button className="profile-cancel-button" type="button" onClick={onShowForm}>Continuer le repas en cours</button></div>}
    {disabled && disabledReason && <p className="recipe-selection" role="status">{disabledReason}</p>}
    <div className="recipe-library-search"><label className="profile-field" htmlFor={`${id}-search`}>Rechercher une recette<span className="profile-input-wrap"><RecipeFilterIcon name="search" className="recipe-search-icon" /><input id={`${id}-search`} type="search" value={query} placeholder="Ex. saumon, pancakes…" onChange={event => setQuery(event.target.value)} /></span></label>
    </div>
    <div className="recipe-category-tiles" role="group" aria-label="Catégories de recettes">
      {[['', 'Toutes les recettes'], ...RECIPE_CATEGORIES].map(([key, label]) => <button type="button" className="profile-cancel-button recipe-category-tile" aria-pressed={filters.category === key} key={key} onClick={() => setFilters(previous => ({ ...previous, category: key }))}>
        <img src={`/images/recipes/${CATEGORY_PHOTOS[key]}`} alt="" width="800" height="600" loading="lazy" onError={event => { event.currentTarget.hidden = true }} />
        <span className="recipe-category-copy"><strong>{label}</strong><small>{RECIPES.filter(recipe => !key || recipe.category === key).length} recettes</small></span>
        {filters.category === key && <RecipeFilterIcon name="check" className="recipe-category-selected" />}
      </button>)}
    </div>
    <div className="recipe-library-filters" role="group" aria-label="Filtres de recettes">
      <button type="button" className="recipe-filter-toggle" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(previous => !previous)}><RecipeFilterIcon name="favorite" />Mes favoris</button>
      <button type="button" className="recipe-filter-toggle" aria-pressed={filters.vegetarian} onClick={() => setFilters(previous => ({ ...previous, vegetarian: !previous.vegetarian }))}><RecipeFilterIcon name="vegetarian" />Végétarien</button>
      <button type="button" className="recipe-filter-toggle" aria-pressed={filters.quick} onClick={() => setFilters(previous => ({ ...previous, quick: !previous.quick }))}><RecipeFilterIcon name="quick" />30 minutes maximum</button>
    </div>
    <details className="recipe-kitchen">
      <summary><span className="recipe-kitchen-icon"><NutritionIcon name="recipes" /></span><span>Qu’avez-vous dans votre cuisine ?<small>{selected.length ? `${selected.length} ingrédient${selected.length > 1 ? 's' : ''} sélectionné${selected.length > 1 ? 's' : ''}` : 'Choisissez vos ingrédients pour affiner les recettes.'}</small></span><RecipeFilterIcon name="chevron" className="recipe-kitchen-chevron" /></summary>
      <div className="recipe-kitchen-content">
        <div className="nutrition-heading"><p className="nutrition-empty">Les recettes réalisables apparaissent en premier.</p><button type="button" className="profile-cancel-button" disabled={!selected.length} onClick={() => setSelected([])}>Effacer la sélection</button></div>
        <label className="profile-field meal-search-label" htmlFor={`${id}-ingredient`}>Rechercher un ingrédient<span className="profile-input-wrap"><RecipeFilterIcon name="search" className="recipe-search-icon" /><input id={`${id}-ingredient`} type="search" value={ingredientQuery} onChange={event => setIngredientQuery(event.target.value)} /></span></label>
        <fieldset className="recipe-ingredients"><legend>Ingrédients disponibles</legend>{ingredients.length ? ingredients.map(([key,label]) => <button type="button" key={key} className="recipe-ingredient-chip" aria-pressed={selected.includes(key)} onClick={() => setSelected(previous => previous.includes(key) ? previous.filter(value => value !== key) : [...previous,key])}>{selected.includes(key) && <RecipeFilterIcon name="check" />}{label}</button>) : <p>Aucun ingrédient ne correspond à cette recherche.</p>}</fieldset>
        <div className="recipe-kitchen-footer"><p className="recipe-selection" role="status">{selected.length ? `Votre sélection : ${selected.map(ingredientName).join(', ')}` : 'Choisissez au moins un ingrédient.'}</p>
          <button type="button" className="recipe-filter-toggle recipe-ready-filter" aria-pressed={onlyReady} onClick={() => setOnlyReady(previous => !previous)}><RecipeFilterIcon name="check" />Recettes réalisables uniquement</button>
        </div>
      </div>
    </details>
    {favorites.error && <div className="recipe-favorites-error"><p className="profile-message profile-message-error" role="alert">Favoris : {favorites.error}</p><button type="button" className="profile-cancel-button" onClick={favorites.reload}>Réessayer les favoris</button></div>}
    {onlyFavorites && favorites.loading ? <p role="status" className="nutrition-empty">Chargement des favoris…</p> : <>
      <p className="recipe-selection" role="status">{recipes.length ? `${recipes.length} recette${recipes.length > 1 ? 's' : ''}` : onlyFavorites && !favorites.error ? 'Aucun favori ne correspond. Ajoutez une recette avec le cœur ou ajustez les filtres.' : onlyReady && !selected.length ? 'Choisissez des ingrédients pour afficher les recettes réalisables.' : 'Aucune recette ne correspond. Modifiez la recherche ou les filtres.'}</p>
      <div className="recipe-grid">{recipes.map(recipe => {
        const value = Number(portions[recipe.id] ?? recipe.portions)
        const valid = Number.isInteger(value) && value >= 1 && value <= 20
        const totals = recipePortionTotals(recipe, catalog)
        const calories = totals.calories
        const favorite = favorites.favorites.includes(recipe.id)
        return <article className="recipe-card" key={recipe.id} aria-labelledby={`${id}-${recipe.id}`}>
          <RecipePhoto recipeId={recipe.id} /><div className="recipe-card-body"><span className="recipe-universe-icon" aria-hidden="true"><NutritionIcon name="recipes" /></span><header><p className="recipe-card-category">{RECIPE_CATEGORIES.find(([key]) => key === recipe.category)?.[1]} · {recipe.minutes} min</p><h4 id={`${id}-${recipe.id}`}>{recipe.name}</h4><span>{recipe.portions} portion(s) · {calories.value == null ? 'Non renseigné' : `${format.format(calories.value)} kcal / portion`}{calories.partial ? ' · Total partiel' : ''}</span></header>
          {selected.length > 0 && <p className={recipe.missing.length ? 'recipe-missing' : 'recipe-ready'}>{recipe.missing.length ? `Il manque ${recipe.missing.length} ingrédient${recipe.missing.length > 1 ? 's' : ''} : ${recipe.missing.map(ingredientName).join(', ')}` : 'Réalisable avec votre sélection'}</p>}
          <div className="recipe-card-macros">{[['protein', 'P'], ['carbs', 'G'], ['fat', 'L']].map(([key, label]) => <span key={key}><b>{label}</b> {totals[key].value == null ? 'Non renseigné' : `${format.format(totals[key].value)} g`}{totals[key].partial && ' · Partiel'}</span>)}</div><div className="recipe-card-tools"><button type="button" className="profile-cancel-button" onClick={() => setDetail(recipe)}>Voir la recette <SiteArrow /></button><button type="button" className="profile-cancel-button recipe-favorite-button" aria-label={`${favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${recipe.name}`} aria-pressed={favorite} disabled={favorites.loading || Boolean(favorites.busy)} onClick={() => favorites.toggle(recipe.id)}>{favorite ? '♥' : '♡'}</button></div>
          <div className="recipe-card-footer"><label className="profile-field" htmlFor={`${id}-portions-${recipe.id}`}>Portions à préparer<span className="profile-input-wrap"><input id={`${id}-portions-${recipe.id}`} type="number" min="1" max="20" step="1" value={portions[recipe.id] ?? recipe.portions} aria-invalid={!valid} aria-describedby={!valid ? `${id}-error-${recipe.id}` : undefined} onChange={event => setPortions(previous => ({ ...previous,[recipe.id]: event.target.value }))} /></span></label>
            {!valid && <p id={`${id}-error-${recipe.id}`} className="profile-field-error" role="alert">Choisissez entre 1 et 20 portions entières.</p>}
            <button type="button" className="profile-save-button" disabled={disabled || !valid} onClick={() => onAdd(resolvedRecipeMeal(recipe, value, catalog))}>Ajouter à mon journal</button></div>
        </div></article>
      })}</div>
    </>}
    {detail && <RecipeDetails key={detail.id} recipe={detail} catalog={catalog} disabled={disabled} onAdd={onAdd} onClose={() => setDetail(null)} favorite={favorites.favorites.includes(detail.id)} favoriteDisabled={favorites.loading || Boolean(favorites.busy)} onFavorite={() => favorites.toggle(detail.id)} />}
  </section>
}
