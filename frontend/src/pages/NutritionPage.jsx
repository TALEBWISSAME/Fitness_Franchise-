import PersonalRecipes from '../components/PersonalRecipes.jsx'
import RecipePhoto from '../components/RecipePhoto.jsx'
import { useEffect, useRef, useState } from 'react'
import { getApi, writeApi, apiResourceUrl } from '../api.js'
import { MEAL_TYPES, parisToday, validMealDate, validateMeal, adjacentMealDate } from '../utils/nutrition.js'
import './NutritionPage.css'
import RecipeFinder from '../components/RecipeFinder.jsx'
import MealFoods, { NutritionValues } from '../components/MealFoods.jsx'
import { dayTotals, nutritionTotals, validateFoods, mealPayload, catalogFood, consumedTotals, mealsWithoutNutrition } from '../utils/mealNutrition.js'

function initialDate() {
  const value = new URLSearchParams(window.location.hash.split('?')[1]).get('date')
  return validMealDate(value ?? '') ? value : parisToday()
}

export default function NutritionPage({ syncLocation = true, dashboard = false }) {
  const [date, setDate] = useState(initialDate)
  const [view, setView] = useState(() => new URLSearchParams(window.location.hash.split('?')[1]).get('view') === 'recipes' ? 'recipes' : 'journal')
  const [result, setResult] = useState({ date: '', meals: [], loading: true, error: '' })
  const [form, setForm] = useState(null)
  const [formFocusVersion, setFormFocusVersion] = useState(0)
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')
  const [message, setMessage] = useState('')
  const [mealError, setMealError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [reload, setReload] = useState(0)
  const [recipesOpen, setRecipesOpen] = useState(false)
  const [catalog, setCatalog] = useState([])
  const [catalogError, setCatalogError] = useState('')
  const [catalogRetry, setCatalogRetry] = useState(0)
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
    if (syncLocation) window.history.replaceState(null, '', `#nutrition?date=${date}${view === 'recipes' ? '&view=recipes' : ''}`)
  }, [date, view, syncLocation])
  useEffect(() => {
    if (view !== 'journal') return
    if (formOpen) {
      input.current?.focus({ preventScroll: true })
      input.current?.closest('form')?.scrollIntoView({ block: 'start', behavior: 'instant' })
    } else if (formFocusVersion > 0) addButton.current?.focus({ preventScroll: true })
  }, [formOpen, formFocusVersion, view])
  const pending = result.date !== date || result.loading
  function change(key, value) {
    setForm(previous => ({ ...previous, [key]: value }))
    setErrors(previous => ({ ...previous, [key]: undefined })); setRequestError('')
  }
  function openMeal(source = {}) {
    setView('journal')
    const foods=(source.foods ?? []).map(food => {
      const entry=food.recipeKey ? catalog.find(entry => entry.recipeKey === food.recipeKey) : null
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
    <PersonalRecipes catalog={catalog} onAdd={addRecipe} disabled={saving} />
    {dashboard && <button className="profile-cancel-button recipe-trigger" type="button" aria-expanded={recipesOpen} aria-controls="recipe-finder"
      onClick={() => setRecipesOpen(previous => !previous)}>Trouver une recette</button>}
    {recipesOpen && <RecipeFinder onAdd={addRecipe} disabled={saving || !catalog.length}
      disabledReason={saving ? 'Enregistrement en cours…' : !catalog.length ? 'Le catalogue des aliments est indisponible ou en cours de chargement.' : ''}
      formOpen={formOpen} onShowForm={() => { setView('journal'); setFormFocusVersion(value => value + 1) }} />}
  </>
  return <><section className="profile-form nutrition-card" aria-labelledby="nutrition-list-title">
    <header className="nutrition-heading">
      <div className="profile-form-heading nutrition-profile-heading">
        <span className="profile-icon-bubble profile-settings-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 3v7m3-7v7M3 6h7m-4 4v11M18 3v18m0-18c-4 3-4 9 0 9" /></svg></span>
        <h2 id="nutrition-list-title">{dashboard || view === 'journal' ? 'Ma nutrition' : 'Mes recettes'}</h2>
      </div>
      <div className="nutrition-actions">
      {!dashboard && <button className="profile-cancel-button recipe-trigger" type="button" aria-expanded={recipesOpen} aria-controls="recipe-finder"
        onClick={() => { setView('recipes'); setRecipesOpen(previous => !previous) }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6" /></svg>
        Trouver une recette</button>}
      <button ref={addButton} className="profile-save-button" type="button" disabled={saving || formOpen}
        aria-expanded={Boolean(form)} aria-controls="meal-form" onClick={() => {
          openMeal()
        }}>Ajouter un repas</button>
      </div>
    </header>
    {catalogError && <div><p className="profile-message profile-message-error" role="alert">Catalogue : {catalogError}</p><button type="button" className="profile-cancel-button" onClick={() => setCatalogRetry(value => value + 1)}>Recharger le catalogue</button></div>}
    {!dashboard && <nav className="nutrition-view-switch" aria-label="Vues nutrition">
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'journal'} disabled={saving} onClick={() => setView('journal')}>Mon journal</button>
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'recipes'} disabled={saving} onClick={() => setView('recipes')}>Mes recettes</button>
    </nav>}
    <div hidden={!dashboard && view !== 'journal'}>
    <div className="nutrition-date-navigation"><label className="profile-field nutrition-date" htmlFor="nutrition-date">Date à consulter
      <span className="profile-input-wrap"><input id="nutrition-date" type="date" value={date} disabled={saving}
        onChange={event => { if (validMealDate(event.target.value)) { setDate(event.target.value); setMessage('') } }} /></span>
    </label><div className="nutrition-actions">
      <button type="button" className="profile-cancel-button" aria-label="Jour précédent" disabled={saving} onClick={()=>setDate(adjacentMealDate(date,-1))}>‹</button>
      <button type="button" className="profile-cancel-button" disabled={saving} onClick={()=>setDate(parisToday())}>Aujourd’hui</button>
      <button type="button" className="profile-cancel-button" aria-label="Jour suivant" disabled={saving} onClick={()=>setDate(adjacentMealDate(date,1))}>›</button>
    </div></div>
    <div aria-busy={pending}>
      {pending ? <p role="status">Chargement des repas…</p> : result.error ? <div>
        <p className="profile-message profile-message-error" role="alert">{result.error}</p>
        <button className="profile-cancel-button" type="button" onClick={() => { setResult(previous => ({ ...previous, loading: true })); setReload(value => value + 1) }}>Réessayer</button>
      </div> : <>
        <section className="nutrition-day" aria-label="Bilan du jour"><h3>Bilan du jour</h3>
          {(unknownMeals>0 || Object.values(day).some(metric=>metric.partial || metric.value==null)) && <p className="nutrition-partial-note" role="status">Bilan partiel{unknownMeals>0 ? ` · ${unknownMeals} repas sans données nutritionnelles` : ' · Certaines valeurs sont manquantes'}</p>}
          <NutritionValues totals={day} title="Valeurs consommées du jour" /></section>
        {result.meals.length ? MEAL_TYPES.map(([type, label]) => {
          const meals = result.meals.filter(meal => meal.type === type)
          return meals.length ? <section className="nutrition-group" key={type} aria-label={label}><h3>{label}</h3><ul className="nutrition-meals">{meals.map(meal => <li key={meal.id}>
            <div className="nutrition-meal-content">
              <header className="nutrition-meal-heading">
                <div className="nutrition-meal-title">{(meal.recipeId || meal.hasPhoto) && <RecipePhoto recipeId={meal.recipeId} thumbnail src={meal.hasPhoto ? apiResourceUrl(`/me/meals/${meal.id}/photo`) : undefined} />}<div><strong>{meal.name}</strong><p className="nutrition-empty">{meal.consumedPortions ?? meal.portions ?? 1} portion(s) consommée(s) sur {meal.portions ?? 1} préparée(s) · {meal.date.split('-').reverse().join('/')}</p></div></div>
                <div className="nutrition-actions">
                  <button type="button" className="profile-cancel-button" disabled={saving || formOpen} onClick={() => openMeal(meal)}>Modifier</button>
                  <button type="button" className="profile-cancel-button nutrition-delete-button" disabled={saving || formOpen} onClick={() => deleteMeal(meal)}>Supprimer</button>
                </div>
              </header>
              <NutritionValues totals={meal.totals ?? consumedTotals(meal.foods ?? [],meal.portions ?? 1,meal.consumedPortions ?? meal.portions ?? 1)} title={`Valeurs consommées de ${meal.name}`} />
              {!!meal.foods?.length && <details className="nutrition-composition"><summary>Voir la composition</summary>
                <p className="nutrition-empty">Quantités pour le plat entier :</p><ul className="meal-food-list">{meal.foods.map((food,index) => <li key={index}>{food.name} · {food.grams} g</li>)}</ul>
              </details>}</div>
            {mealError?.id === meal.id && <p className="profile-message profile-message-error nutrition-meal-error" role="alert">{mealError.text}</p>}
          </li>)}</ul></section> : null
        }) : <p className="nutrition-empty">{date === parisToday() ? 'Aucun repas enregistré aujourd’hui' : 'Aucun repas enregistré pour cette date'}</p>}
      </>}
    </div>
    {message && <p className="profile-message profile-message-success" role="status">{message}</p>}
    {!form && requestError && <p className="profile-message profile-message-error" role="alert">{requestError}</p>}
    <div id="meal-form">{form && <form className="nutrition-form" noValidate onSubmit={submit} aria-busy={saving}>
      <h3>{form.id ? 'Modifier le repas' : 'Ajouter un repas'}</h3>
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
      <MealFoods catalog={catalog} foods={form.foods} errors={errors} disabled={saving} onChange={foods => { change('foods', foods); setErrors({}) }} />
      <section className="nutrition-preview" aria-label="Aperçu avant enregistrement">
        <div><h3>Total du plat</h3><NutritionValues totals={nutritionTotals(form.foods)} title="Total du plat entier" /></div>
        <div><h3>Total consommé</h3><p className="nutrition-empty">{form.consumedPortions || '—'} portion(s) sur {form.portions || '—'} préparée(s)</p>
          <NutritionValues totals={consumedTotals(form.foods,form.portions,form.consumedPortions)} title="Total consommé à enregistrer" /></div>
      </section>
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
    {!dashboard && <div hidden={view !== 'recipes'}>
      <p className="nutrition-empty">Date du journal sélectionnée : {date.split('-').reverse().join('/')}. Vous pourrez ajuster la date et les portions avant d’enregistrer le repas.</p>
      {recipes}
    </div>}
  </section>
  {dashboard && <section className="profile-form wellness-recipes" aria-label="Mes recettes">{recipes}</section>}
  </>
}
