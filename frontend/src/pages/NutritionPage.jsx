import { NutritionBanner, NutritionIcon, DailyNutrition, MacroDistribution } from '../components/NutritionVisuals.jsx'
import { SiteArrow } from '../components/PublicSiteChrome.jsx'
import useNutritionMotion from '../hooks/useNutritionMotion.js'
import PersonalRecipes from '../components/PersonalRecipes.jsx'
import RecipePhoto from '../components/RecipePhoto.jsx'
import { useEffect, useRef, useState } from 'react'
import { getApi, writeApi, apiResourceUrl } from '../api.js'
import { MEAL_TYPES, parisToday, validMealDate, validateMeal, adjacentMealDate } from '../utils/nutrition.js'
import './NutritionPage.css'
import '../components/NutritionTabs.css'
import RecipeFinder from '../components/RecipeFinder.jsx'
import MealFoods, { NutritionValues } from '../components/MealFoods.jsx'
import { NutritionGoals, NutritionHistory } from '../components/NutritionInsights.jsx'
import { dayTotals, nutritionTotals, validateFoods, mealPayload, catalogFood, consumedTotals, mealsWithoutNutrition } from '../utils/mealNutrition.js'

import '../components/NutritionPremium.css'
import '../components/NutritionJournal.css'

const MEAL_AMBIENCES = {
  BREAKFAST: ['breakfast', 'M3 17h18M5 13a7 7 0 0 1 14 0M12 2v3M3 7l2 2m14 0 2-2M6 21h12'],
  LUNCH: ['lunch', 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  DINNER: ['dinner', 'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z'],
  SNACK: ['snack', 'M13 2 4 14h7l-1 8 10-13h-7Z'],
}

const NUTRITION_INTROS = {
  journal: {
    title: 'Ma', accent: 'nutrition', photo: 'poulet-riz-courgette.webp',
    description: 'Une alimentation qui vous ressemble. Suivez vos apports et composez vos repas.',
  },
  recipes: {
    title: 'Bibliothèque de', accent: 'recettes', photo: 'saumon-legumes.webp',
    description: '30 recettes, des ingrédients simples et le plaisir de cuisiner.',
  },
  personal: {
    title: 'Mes recettes', accent: 'personnelles', photo: 'salade-quinoa.webp',
    description: 'Votre cuisine, vos idées. Un espace qui reste privé.',
  },
  history: {
    title: 'Mon', accent: 'évolution', photo: '/images/fitness-premium/functional.png',
    description: 'Sept jours pour comprendre vos apports, à votre rythme.',
  },
}

function initialDate() {
  const value = new URLSearchParams(window.location.hash.split('?')[1]).get('date')
  return validMealDate(value ?? '') ? value : parisToday()
}

export default function NutritionPage({ syncLocation = true, dashboard = false }) {
  const [goals, setGoals] = useState(null)
  const [date, setDate] = useState(initialDate)
  const [view, setView] = useState(() => {
    const requested = new URLSearchParams(window.location.hash.split('?')[1]).get('view')
    return ['recipes', 'history', 'personal'].includes(requested) ? requested : 'journal'
  })
  const [result, setResult] = useState({ date: '', meals: [], loading: true, error: '' })
  const [form, setForm] = useState(null)
  const [formFocusVersion, setFormFocusVersion] = useState(0)
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')
  const [message, setMessage] = useState('')
  const [mealError, setMealError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [reload, setReload] = useState(0)
  const [recipesOpen, setRecipesOpen] = useState(() => new URLSearchParams(window.location.hash.split('?')[1]).get('view') === 'recipes')
  const [catalog, setCatalog] = useState([])
  const [catalogError, setCatalogError] = useState('')
  const [catalogRetry, setCatalogRetry] = useState(0)
  const surface = useRef(null)
  const input = useRef(null)
  const addButton = useRef(null)
  const lock = useRef(false)
  const formOpen = Boolean(form)
  const day=dayTotals(result.meals)
  const unknownMeals=mealsWithoutNutrition(result.meals)
  function errorMessage(error) {
    return error instanceof TypeError ? 'Le serveur est inaccessible. Réessayez dans un instant.' : error.message
  }
  useEffect(() => {
    const controller = new AbortController()
    getApi('/foods', controller.signal).then(entries => {
      if (!controller.signal.aborted) { setCatalog(entries); setCatalogError('') }
    }).catch(error => { if (!controller.signal.aborted) setCatalogError(errorMessage(error)) })
    return () => controller.abort()
  }, [catalogRetry])
  useEffect(() => {
    const controller = new AbortController()
    getApi(`/me/meals?date=${encodeURIComponent(date)}`, controller.signal).then(meals => {
      if (!controller.signal.aborted) setResult({ date, meals, loading: false, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ date, meals: [], loading: false, error: errorMessage(error) })
    })
    return () => controller.abort()
  }, [date, reload])
  useEffect(() => {
    if (syncLocation) window.history.replaceState(null, '', `#nutrition?date=${date}${view !== 'journal' ? `&view=${view}` : ''}`)
  }, [date, view, syncLocation])
  useEffect(() => {
    if (view !== 'journal') return
    if (formOpen) {
      input.current?.focus({ preventScroll: true })
      input.current?.closest('form')?.scrollIntoView({ block: 'start', behavior: 'instant' })
    } else if (formFocusVersion > 0) addButton.current?.focus({ preventScroll: true })
  }, [formOpen, formFocusVersion, view])
  const pending = result.date !== date || result.loading
  useNutritionMotion(surface, view, pending)
  function change(key, value) {
    setForm(previous => ({ ...previous, [key]: value }))
    setErrors(previous => ({ ...previous, [key]: undefined })); setRequestError('')
  }
  function openMeal(source = {}) {
    setView('journal')
    const foods=(source.foods ?? []).map(food => {
      const entry=food.recipeKey ? catalog.find(entry => entry.id === food.foodId || entry.recipeKey === food.recipeKey) : null
      return entry ? catalogFood(entry,food.grams) : food
    })
    setForm({ name: '', type: 'LUNCH', date, portions: 1, ...source, consumedPortions: source.consumedPortions ?? source.portions ?? 1, foods }); setErrors({}); setRequestError(''); setMealError(null); setMessage('')
    setFormFocusVersion(value => value + 1)
  }
  function addRecipe(source) {
    if (form && !form.id && form.name === source.name && form.recipeId === source.recipeId) {
      setView('journal')
      setFormFocusVersion(value => value + 1)
      return
    }
    if (form && !window.confirm('Un repas est déjà en cours. Le remplacer par cette recette ? Les modifications non enregistrées seront perdues.')) return
    openMeal(source)
  }
  async function deleteMeal(meal) {
    if (lock.current || !window.confirm(`Supprimer le repas « ${meal.name} » ?`)) return
    lock.current = true; setSaving(true); setMealError(null); setMessage('')
    try {
      await writeApi(`/me/meals/${meal.id}`, undefined, 'DELETE')
      setResult(previous => ({ ...previous, meals: previous.meals.filter(entry => entry.id !== meal.id) })); setMessage('Repas supprimé.')
    } catch (error) { setMealError({ id: meal.id, text: errorMessage(error) }) }
    finally { lock.current = false; setSaving(false) }
  }
  async function submit(event) {
    event.preventDefault()
    if (lock.current) return
    const next = { ...validateMeal(form), ...validateFoods(form) }
    setErrors(next); setRequestError('')
    if (Object.keys(next).length) {
      event.currentTarget.querySelector(`[name="${Object.keys(next)[0]}"]`)?.focus()
      return
    }
    lock.current = true; setSaving(true)
    try {
      const meal = await writeApi(`/me/meals${form.id ? `/${form.id}` : ''}`, mealPayload(form), form.id ? 'PUT' : 'POST')
      setDate(meal.date); setReload(value => value + 1)
      setResult({ date: '', meals: [], loading: true, error: '' })
      setForm(null); setMessage('Repas enregistré.')
    } catch (error) { setRequestError(errorMessage(error)) }
    finally { lock.current = false; setSaving(false) }
  }
  const recipes = <>
    {dashboard && <PersonalRecipes catalog={catalog} onAdd={addRecipe} disabled={saving} />}
    {dashboard && <button className="profile-cancel-button recipe-trigger" type="button" aria-expanded={recipesOpen} aria-controls="recipe-finder"
      onClick={() => setRecipesOpen(previous => !previous)}>Trouver une recette</button>}
    {recipesOpen && <RecipeFinder catalog={catalog} onAdd={addRecipe} disabled={saving || !catalog.length}
      disabledReason={saving ? 'Enregistrement en cours…' : !catalog.length ? 'Le catalogue des aliments est indisponible ou en cours de chargement.' : ''}
      formOpen={formOpen} onShowForm={() => { setView('journal'); setFormFocusVersion(value => value + 1) }} />}
  </>
  return <><section ref={surface} data-view={view} className={`profile-form nutrition-surface nutrition-card${dashboard ? ' nutrition-dashboard-embedded' : ' nutrition-premium'}`} aria-labelledby="nutrition-list-title">
    {!dashboard && <NutritionBanner {...NUTRITION_INTROS[view]} />}
    <header className="nutrition-heading nutrition-top-actions"><div className="nutrition-section-intro"><span className="nutrition-kicker">VOTRE ESPACE PERSONNEL</span><h2 id="nutrition-list-title">{view === 'recipes' ? 'À cuisiner aujourd’hui' : view === 'personal' ? 'Ma cuisine' : view === 'history' ? 'Les sept derniers jours' : 'Mon journal'}</h2></div><div className="nutrition-actions">
      {!dashboard && <button className="profile-cancel-button recipe-trigger" type="button" onClick={() => { setView('recipes'); setRecipesOpen(true) }}>Trouver une recette <SiteArrow /></button>}
      <button ref={addButton} className="profile-save-button" type="button" disabled={saving || formOpen} aria-expanded={Boolean(form)} aria-controls="meal-form" onClick={() => openMeal()}>Ajouter un repas</button>
    </div></header>
    {catalogError && <div><p className="profile-message profile-message-error" role="alert">Catalogue : {catalogError}</p><button type="button" className="profile-cancel-button" onClick={() => setCatalogRetry(value => value + 1)}>Recharger le catalogue</button></div>}
    {!dashboard && <nav className="nutrition-view-switch" aria-label="Vues nutrition">
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'journal'} disabled={saving} onClick={() => setView('journal')}><NutritionIcon name="journal" />Journal</button>
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'recipes'} disabled={saving} onClick={() => { setView('recipes'); setRecipesOpen(true) }}><NutritionIcon name="recipes" />Recettes</button>
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'personal'} disabled={saving} onClick={() => setView('personal')}><NutritionIcon name="personal" />Mes créations</button>
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'history'} disabled={saving} onClick={() => setView('history')}><NutritionIcon name="history" />Évolution</button>
    </nav>}
    <div className="nutrition-date-navigation"><label className="profile-field nutrition-date" htmlFor="nutrition-date">Date à consulter
      <span className="profile-input-wrap"><input id="nutrition-date" type="date" value={date} disabled={saving}
        onChange={event => { if (validMealDate(event.target.value)) { setDate(event.target.value); setMessage('') } }} /></span>
    </label><div className="nutrition-actions">
      <button type="button" className="profile-cancel-button" aria-label="Jour précédent" disabled={saving} onClick={()=>setDate(adjacentMealDate(date,-1))}>‹</button>
      <button type="button" className="profile-cancel-button" disabled={saving} onClick={()=>setDate(parisToday())}>Aujourd’hui</button>
      <button type="button" className="profile-cancel-button" aria-label="Jour suivant" disabled={saving} onClick={()=>setDate(adjacentMealDate(date,1))}>›</button>
    </div></div>
    <div hidden={!dashboard && view !== 'journal'}>
    <div aria-busy={pending}>
      {pending ? <p className="nutrition-state" role="status">Chargement de votre journal…</p> : result.error ? <div className="nutrition-state">
        <p className="profile-message profile-message-error" role="alert">{result.error}</p>
        <button className="profile-cancel-button" type="button" onClick={() => { setResult(previous => ({ ...previous, loading: true })); setReload(value => value + 1) }}>Réessayer</button>
      </div> : <>
        <div className="nutrition-overview"><section className="nutrition-day" aria-label="Bilan du jour"><header className="nutrition-heading"><h3>Bilan du jour</h3><span className="nutrition-day-count">{result.meals.length} repas enregistré{result.meals.length > 1 ? 's' : ''}</span></header><p className="nutrition-empty">Portions consommées · <time dateTime={date}>{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))}</time></p>
          {(unknownMeals>0 || Object.values(day).some(metric=>metric.partial || metric.value==null)) && <p className="nutrition-partial-note" role="status">Bilan partiel{unknownMeals>0 ? ` · ${unknownMeals} repas sans données nutritionnelles` : ' · Certaines valeurs sont manquantes'}</p>}
          <div aria-label="Valeurs consommées du jour"><DailyNutrition totals={day} goals={goals} /></div>
          {!result.meals.length && <p className="nutrition-empty">Aucun apport enregistré. Ces valeurs ne décrivent pas votre consommation réelle.</p>}</section>
          <NutritionGoals totals={day} onValues={setGoals} />
        </div>
        <header className="nutrition-journal-heading"><h3>Mon journal alimentaire</h3><span className="nutrition-empty">Les quantités consommées comptent dans le bilan.</span></header>
        <div className="nutrition-category-grid">{MEAL_TYPES.map(([type, label]) => {
          const meals = result.meals.filter(meal => meal.type === type)
          const [photo, icon] = MEAL_AMBIENCES[type]
          return <section className="nutrition-group" key={type} data-meal-type={type} aria-label={label}><header className="nutrition-category-banner"><img src={`/images/nutrition/${photo}-banner.webp`} alt="" loading="lazy" decoding="async" /><div><span className="nutrition-category-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg></span><div><h3>{type === 'SNACK' ? 'Collations' : label}</h3></div><span className="nutrition-category-count">{meals.length} repas</span></div></header>{!meals.length && <p className="nutrition-category-empty">Aucun repas enregistré dans cette catégorie pour cette date.</p>}<ul className="nutrition-meals">{meals.map(meal => <li key={meal.id}>
            <div className="nutrition-meal-content nutrition-meal-with-photo">
              <RecipePhoto recipeId={meal.recipeId} thumbnail src={meal.hasPhoto ? apiResourceUrl(`/me/meals/${meal.id}/photo`) : undefined} />
              <header className="nutrition-meal-heading">
                <div className="nutrition-meal-title"><strong>{meal.name}</strong><p className="nutrition-empty">{meal.consumedPortions ?? meal.portions ?? 1} portion(s) consommée(s) sur {meal.portions ?? 1} préparée(s) · <time dateTime={meal.date}>{meal.date.split('-').reverse().join('/')}</time></p></div>
                <div className="nutrition-actions">
                  <button type="button" className="profile-cancel-button" disabled={saving || formOpen} aria-label={`Modifier le repas ${meal.name}`} title="Modifier" onClick={() => openMeal(meal)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14v6Z" /></svg></button>
                  <button type="button" className="profile-cancel-button nutrition-delete-button" disabled={saving || formOpen} aria-label={`Supprimer le repas ${meal.name}`} title="Supprimer" onClick={() => deleteMeal(meal)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" /></svg></button>
                </div>
              </header>
              <NutritionValues totals={meal.totals ?? consumedTotals(meal.foods ?? [],meal.portions ?? 1,meal.consumedPortions ?? meal.portions ?? 1)} title={`Valeurs consommées de ${meal.name}`} />
              <details className="nutrition-composition"><summary>Voir la composition</summary>
                {meal.foods?.length ? <><p className="nutrition-empty">Quantités pour le plat entier :</p><ul className="meal-food-list">{meal.foods.map((food,index) => <li key={index}>{food.name} · {food.grams} g</li>)}</ul></> : <p className="nutrition-empty">Ce repas historique contient uniquement un nom.</p>}
                <div className="nutrition-preview"><div><h4>Total du plat</h4><NutritionValues totals={meal.dishTotals ?? nutritionTotals(meal.foods ?? [])} title={`Plat entier de ${meal.name}`} /></div><div className="nutrition-consumed-preview"><h4>Total consommé</h4><NutritionValues totals={meal.totals ?? consumedTotals(meal.foods ?? [], meal.portions ?? 1, meal.consumedPortions ?? meal.portions ?? 1)} title={`Consommation de ${meal.name}`} /></div></div>
              </details></div>
            {mealError?.id === meal.id && <p className="profile-message profile-message-error nutrition-meal-error" role="alert">{mealError.text}</p>}
          </li>)}</ul>{meals.length > 1 && <footer className="nutrition-category-total"><h4>Sous-total · {label}</h4><NutritionValues totals={dayTotals(meals)} title={`Sous-total consommé · ${label}`} /></footer>}</section>
        })}</div>
      </>}
    </div>
    {message && <p className="profile-message profile-message-success" role="status">{message}</p>}
    {!form && requestError && <p className="profile-message profile-message-error" role="alert">{requestError}</p>}
    <div id="meal-form">{form && <form className="nutrition-form nutrition-meal-form" noValidate onSubmit={submit} aria-busy={saving}>
      <h3>{form.id ? 'Modifier le repas' : 'Ajouter un repas'}</h3>
      {form.nutritionNote && <p className="nutrition-empty" role="note">{form.nutritionNote}</p>}
      <div className="profile-field"><label htmlFor="meal-name">Nom du repas (obligatoire)</label>
        <span className="profile-input-wrap"><input ref={input} id="meal-name" name="name" required maxLength={120}
          value={form.name} disabled={saving} onChange={event => change('name', event.target.value)}
          aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'meal-name-error' : undefined} /></span>
        {errors.name && <p id="meal-name-error" className="profile-field-error" role="alert">{errors.name}</p>}
      </div>
      <div className="profile-fields"><div className="profile-field"><label htmlFor="meal-portions">Portions préparées</label>
        <span className="profile-input-wrap"><input id="meal-portions" name="portions" type="number" min="0.01" max="20" step="0.01" value={form.portions} disabled={saving}
          aria-invalid={Boolean(errors.portions)} aria-describedby={errors.portions ? 'meal-portions-error' : 'meal-portions-help'} onChange={event=>change('portions',event.target.value)} /></span>
        {errors.portions && <p id="meal-portions-error" className="profile-field-error" role="alert">{errors.portions}</p>}
      </div><div className="profile-field"><label htmlFor="meal-consumed-portions">Portions consommées</label>
        <span className="profile-input-wrap"><input id="meal-consumed-portions" name="consumedPortions" type="number" min="0.01" max={form.portions || 20} step="0.01" value={form.consumedPortions} disabled={saving}
          aria-invalid={Boolean(errors.consumedPortions)} aria-describedby={errors.consumedPortions?'meal-consumed-error':'meal-portions-help'} onChange={event=>change('consumedPortions',event.target.value)} /></span>
        {errors.consumedPortions && <p id="meal-consumed-error" className="profile-field-error" role="alert">{errors.consumedPortions}</p>}
      </div></div>
      <p className="nutrition-empty" id="meal-portions-help">Les aliments décrivent le plat entier. Changer les portions ne modifie pas les grammes : seule la part consommée est ajoutée au bilan.</p>
      <div className="nutrition-composer-layout"><MealFoods catalog={catalog} foods={form.foods} errors={errors} disabled={saving} onChange={foods => { change('foods', foods); setErrors({}) }} />
      <section className="nutrition-preview nutrition-composer-totals" aria-label="Aperçu avant enregistrement">
        <div><h3>Total du plat</h3><NutritionValues totals={nutritionTotals(form.foods)} title="Total du plat entier" /></div>
        <div className="nutrition-consumed-preview"><h3>Total consommé</h3><p className="nutrition-empty">{form.consumedPortions || '—'} portion(s) sur {form.portions || '—'} préparée(s)</p>
          <NutritionValues totals={consumedTotals(form.foods,form.portions,form.consumedPortions)} title="Total consommé à enregistrer" /><MacroDistribution values={Object.fromEntries(Object.entries(consumedTotals(form.foods,form.portions,form.consumedPortions)).map(([key, metric]) => [key, metric.partial ? null : metric.value]))} /></div>
      </section></div>
      <div className="profile-fields">
        <div className="profile-field"><label htmlFor="meal-type">Type de repas</label>
          <span className="profile-input-wrap"><select id="meal-type" name="type" value={form.type} disabled={saving}
            aria-invalid={Boolean(errors.type)} aria-describedby={errors.type ? 'meal-type-error' : undefined}
            onChange={event => change('type', event.target.value)}>{MEAL_TYPES.map(([type, label]) => <option key={type} value={type}>{label}</option>)}</select></span>
          {errors.type && <p id="meal-type-error" className="profile-field-error" role="alert">{errors.type}</p>}
        </div>
        <div className="profile-field"><label htmlFor="meal-date">Date du repas</label>
          <span className="profile-input-wrap"><input id="meal-date" name="date" type="date" value={form.date} disabled={saving} required
            aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? 'meal-date-error' : undefined}
            onChange={event => change('date', event.target.value)} /></span>
          {errors.date && <p id="meal-date-error" className="profile-field-error" role="alert">{errors.date}</p>}
        </div>
      </div>
      {requestError && <p className="profile-message profile-message-error" role="alert">{requestError}</p>}
      <div className="nutrition-actions"><button className="profile-save-button" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer le repas'}</button>
        <button type="button" className="profile-cancel-button" disabled={saving} onClick={() => setForm(null)}>Annuler</button></div>
    </form>}</div>
    </div>
    {!dashboard && view === 'history' && <NutritionHistory date={date} reload={reload} goals={goals} />}
    {!dashboard && view === 'personal' && <PersonalRecipes catalog={catalog} onAdd={addRecipe} disabled={saving} />}
    {!dashboard && <div hidden={view !== 'recipes'}>
      <p className="nutrition-empty">Date du journal sélectionnée : {date.split('-').reverse().join('/')}. Vous pourrez ajuster la date et les portions avant d’enregistrer le repas.</p>
      {recipes}
    </div>}
  </section>
  {dashboard && <section className="profile-form nutrition-surface wellness-recipes" aria-label="Mes recettes">{recipes}</section>}
  </>
}
