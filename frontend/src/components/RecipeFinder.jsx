import { SiteArrow } from './PublicSiteChrome.jsx'
import { NutritionIcon } from './NutritionVisuals.jsx'
import { useEffect, useId, useRef, useState } from 'react'
import RecipePhoto from './RecipePhoto.jsx'
import RecipeDetails from './RecipeDetails.jsx'
import { resolvedRecipeMeal, recipePortionTotals } from '../utils/publicRecipes.js'
import { RECIPES, RECIPE_CATEGORIES, findRecipes, filterRecipeLibrary, ingredientName, RECIPE_FOOD_IDS } from '../dev/recipes.js'
import useNutritionFavorites from '../hooks/useNutritionFavorites.js'
import './RecipeLibrary.css'
import './RecipeFilters.css'
import './RecipeExperience.css'
import { RecipeSearch, RecipeUiIcon } from './NutritionRecipeUi.jsx'
import RecipeKitchen from './RecipeKitchen.jsx'

const DISCOVERY_CATEGORIES = [
 ['BREAKFAST','Petit-déjeuner','/images/nutrition/breakfast-banner.webp','Pour bien commencer la journée.','breakfast'],
 ['LUNCH','Déjeuner','/images/nutrition/lunch-banner.webp','Une pause pleine de saveurs.','lunch'],
 ['DINNER','Dîner','/images/nutrition/dinner-banner.webp','Le plaisir de cuisiner le soir.','dinner'],
 ['SNACKS','Collations et boissons','/images/recipes/smoothie-fraise.webp','Une petite faim, une pause fraîcheur.','snack'],
]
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
  const [chosen,setChosen]=useState([])
  const [kitchenOpen,setKitchenOpen]=useState(false)
  const [browse,setBrowse]=useState(null)
  const selected=Object.entries(RECIPE_FOOD_IDS).filter(([,id])=>chosen.includes(id)).map(([key])=>key)
  const [onlyReady, setOnlyReady] = useState(false)
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [filters, setFilters] = useState({ category: '', vegetarian: false, quick: false })
  const [detail, setDetail] = useState(null)
  const library = useRef(null)
  const favorites = useNutritionFavorites()
  const searching=Boolean(query.trim())
  const showResults=searching || browse!==null || onlyFavorites || filters.vegetarian || filters.quick || chosen.length>0 || onlyReady
  const search = { ...filters, query }
  const recipes = (chosen.length ? selected.length ? findRecipes(selected, onlyReady, search) : [] : onlyReady ? [] : filterRecipeLibrary(search))
    .filter(recipe => !onlyFavorites || favorites.favorites.includes(recipe.id))
    .filter(recipe=>searching || filters.category || browse!=='SNACKS' || ['SNACK','DRINK'].includes(recipe.category))
  const returnButton=useRef(null)
  const resultHeading=useRef(null)
  function discover(key){setBrowse(key);setQuery('');setFilters(previous=>({...previous,category:key==='SNACKS'||key==='ALL'?'':key}));requestAnimationFrame(()=>resultHeading.current?.focus({preventScroll:true}))}
  function back(){setBrowse(null);setQuery('');setOnlyFavorites(false);setOnlyReady(false);setChosen([]);setFilters({category:'',vegetarian:false,quick:false});requestAnimationFrame(()=>returnButton.current?.focus({preventScroll:true}))}
  useEffect(()=>{
    const root=library.current,motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    if(!root || !window.IntersectionObserver || motion.matches)return
    const observer=new IntersectionObserver(items=>items.forEach(item=>{if(item.isIntersecting){item.target.dataset.recipeReveal='visible';observer.unobserve(item.target)}}),{root:root.closest('.member-profile'),threshold:0})
    root.querySelectorAll('.recipe-discovery-card').forEach(element=>{element.dataset.recipeReveal='pending';observer.observe(element)})
    const reveal=()=>{if(motion.matches)root.querySelectorAll('.recipe-discovery-card').forEach(e=>e.dataset.recipeReveal='visible')}
    motion.addEventListener('change',reveal)
    return()=>{observer.disconnect();motion.removeEventListener('change',reveal);root.querySelectorAll('.recipe-discovery-card').forEach(e=>e.dataset.recipeReveal='visible')}
  },[showResults])
  return <section ref={library} id="recipe-finder" className="recipe-finder recipe-library" aria-labelledby={`${id}-title`}>
    <header className="nutrition-heading"><div><h3 id={`${id}-title`}>Bibliothèque de recettes</h3><p className="nutrition-empty">{RECIPES.length} idées pour cuisiner, avec des portions et des ingrédients ajustables.</p></div></header>
    {formOpen && <div className="recipe-form-notice"><p>Un formulaire de repas est déjà ouvert dans le journal.</p><button className="profile-cancel-button" type="button" onClick={onShowForm}>Continuer le repas en cours</button></div>}
    {disabled && disabledReason && <p className="recipe-selection" role="status">{disabledReason}</p>}
    <div className="recipe-discovery-toolbar"><RecipeSearch id={`${id}-search`} label={`Rechercher parmi les ${RECIPES.length} recettes`} value={query} onChange={value=>{setQuery(value);if(value.trim()){setFilters(previous=>({...previous,category:''}));setBrowse(null)}}} placeholder="Un plat, une envie… saumon, pancakes" /><div className="recipe-discovery-access"><button type="button" className="recipe-text-action" onClick={()=>discover('ALL')}>Toutes les recettes</button><button type="button" className="recipe-text-action" aria-pressed={onlyFavorites} onClick={()=>setOnlyFavorites(value=>!value)}><RecipeUiIcon name="favorite" />Mes favoris</button></div></div>
    {!showResults && <div className="recipe-discovery-grid" aria-label="Catégories de recettes">{DISCOVERY_CATEGORIES.map(([key,label,photo,description,icon],index)=><article className="recipe-discovery-card" key={key} style={{'--recipe-delay':`${index*65}ms`}}><div className="recipe-discovery-photo"><img src={photo} alt="" loading="lazy" width="800" height="600" /><span>{RECIPES.filter(recipe=>key==='SNACKS'?['SNACK','DRINK'].includes(recipe.category):recipe.category===key).length} recettes</span></div><div className="recipe-discovery-content"><span className="recipe-discovery-icon"><RecipeUiIcon name={icon} /></span><h3>{label}</h3><p>{description}</p><button ref={index===0?returnButton:undefined} type="button" onClick={()=>discover(key)} aria-label={`Découvrir : ${label}`}>Découvrir<SiteArrow /></button></div></article>)}</div>}
    {showResults && <header className="recipe-results-heading"><button className="recipe-text-action" type="button" onClick={back}><RecipeUiIcon name="back" />Retour aux catégories</button><div><h3 ref={resultHeading} tabIndex={-1}>{searching?'Résultats de recherche':onlyFavorites?'Mes favoris':DISCOVERY_CATEGORIES.find(([key])=>key===browse)?.[1]||'Toutes les recettes'}</h3><span>{recipes.length} recette{recipes.length>1?'s':''}</span></div></header>}
    {showResults && <div className="recipe-internal-categories" role="group" aria-label="Filtrer par catégorie">{[['','Toutes les recettes'],...RECIPE_CATEGORIES].map(([key,label])=><button type="button" key={key} aria-pressed={filters.category===key && (key!==''||browse!=='SNACKS')} onClick={()=>{setFilters(previous=>({...previous,category:key}));setBrowse(key||'ALL')}}>{label}</button>)}</div>}
    {showResults && <div className="recipe-library-filters" role="group" aria-label="Filtres de recettes">
      <button type="button" className="recipe-filter-toggle" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(previous => !previous)}><RecipeFilterIcon name="favorite" />Mes favoris</button>
      <button type="button" className="recipe-filter-toggle" aria-pressed={filters.vegetarian} onClick={() => setFilters(previous => ({ ...previous, vegetarian: !previous.vegetarian }))}><RecipeFilterIcon name="vegetarian" />Végétarien</button>
      <button type="button" className="recipe-filter-toggle" aria-pressed={filters.quick} onClick={() => setFilters(previous => ({ ...previous, quick: !previous.quick }))}><RecipeFilterIcon name="quick" />30 minutes maximum</button>
    </div>}
    <section className="recipe-compose-invitation"><div><span className="nutrition-kicker">VOTRE CUISINE, VOTRE INSPIRATION</span><h3>Composez votre repas</h3><p>Choisissez vos ingrédients, découvrez les recettes compatibles ou créez votre propre assiette.</p></div><button className="profile-cancel-button" type="button" onClick={()=>setKitchenOpen(true)}><NutritionIcon name="recipes" />Choisir mes ingrédients{chosen.length>0&&` (${chosen.length})`}</button></section>
    {selected.length>0 && <div className="recipe-selected-summary"><span>{selected.map(ingredientName).join(' · ')}</span><button type="button" className="recipe-text-action" onClick={()=>setChosen([])}>Effacer la sélection</button></div>}
    {kitchenOpen && <RecipeKitchen catalog={catalog} chosen={chosen} onChange={setChosen} onlyReady={onlyReady} onReady={setOnlyReady} onClose={()=>setKitchenOpen(false)} onFind={()=>{setKitchenOpen(false);setBrowse('ALL');setQuery('');setFilters(previous=>({...previous,category:''}));requestAnimationFrame(()=>resultHeading.current?.focus({preventScroll:true}))}} onAdd={onAdd} disabled={disabled} />}
    {favorites.error && <div className="recipe-favorites-error"><p className="profile-message profile-message-error" role="alert">Favoris : {favorites.error}</p><button type="button" className="profile-cancel-button" onClick={favorites.reload}>Réessayer les favoris</button></div>}
    {showResults && (onlyFavorites && favorites.loading ? <p role="status" className="nutrition-empty">Chargement des favoris…</p> : <>
      <p className="recipe-selection" role="status">{recipes.length ? `${recipes.length} recette${recipes.length > 1 ? 's' : ''}` : onlyFavorites && !favorites.error ? 'Aucun favori ne correspond. Ajoutez une recette avec le cœur ou ajustez les filtres.' : onlyReady && !selected.length ? 'Choisissez des ingrédients pour afficher les recettes réalisables.' : 'Aucune recette ne correspond. Modifiez la recherche ou les filtres.'}</p>
      <div className="recipe-grid">{recipes.map(recipe => {
        const totals = recipePortionTotals(recipe, catalog)
        const calories = totals.calories
        const favorite = favorites.favorites.includes(recipe.id)
        return <article className="recipe-card" key={recipe.id} aria-labelledby={`${id}-${recipe.id}`}>
          <RecipePhoto recipeId={recipe.id} /><div className="recipe-card-body"><span className="recipe-universe-icon" aria-hidden="true"><NutritionIcon name="recipes" /></span><header><p className="recipe-card-category">{RECIPE_CATEGORIES.find(([key]) => key === recipe.category)?.[1]} · {recipe.minutes} min</p><h4 id={`${id}-${recipe.id}`}>{recipe.name}</h4><span>{recipe.portions} portion(s) · {calories.value == null ? 'Non renseigné' : `${format.format(calories.value)} kcal / portion`}{calories.partial ? ' · Total partiel' : ''}</span></header>
          {selected.length > 0 && <p className={recipe.missing.length ? 'recipe-missing' : 'recipe-ready'}>{recipe.missing.length ? `Il manque ${recipe.missing.length} ingrédient${recipe.missing.length > 1 ? 's' : ''} : ${recipe.missing.map(ingredientName).join(', ')}` : 'Réalisable avec votre sélection'}</p>}
          <div className="recipe-card-macros">{[['protein', 'P'], ['carbs', 'G'], ['fat', 'L']].map(([key, label]) => <span key={key}><b>{label}</b> {totals[key].value == null ? 'Non renseigné' : `${format.format(totals[key].value)} g`}{totals[key].partial && ' · Partiel'}</span>)}</div><div className="recipe-card-tools"><button type="button" className="profile-cancel-button" onClick={() => setDetail(recipe)}>Voir la recette <SiteArrow /></button><button type="button" className="profile-cancel-button recipe-favorite-button" aria-label={`${favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${recipe.name}`} aria-pressed={favorite} disabled={favorites.loading || Boolean(favorites.busy)} onClick={() => favorites.toggle(recipe.id)}>{favorite ? '♥' : '♡'}</button></div>
          <div className="recipe-card-footer"><button type="button" className="profile-save-button" disabled={disabled} onClick={() => onAdd(resolvedRecipeMeal(recipe,recipe.portions,catalog))}>Ajouter à mon journal</button></div>
        </div></article>
      })}</div>
    </>)}
    {detail && <RecipeDetails key={detail.id} recipe={detail} catalog={catalog} disabled={disabled} onAdd={onAdd} onClose={() => setDetail(null)} favorite={favorites.favorites.includes(detail.id)} favoriteDisabled={favorites.loading || Boolean(favorites.busy)} onFavorite={() => favorites.toggle(detail.id)} />}
  </section>
}
