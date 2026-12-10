import { useEffect, useRef, useState } from 'react'
import { getApi, writeApi, uploadPhoto, apiResourceUrl } from '../api.js'
import MealFoods, { NutritionValues } from './MealFoods.jsx'
import RecipePhoto from './RecipePhoto.jsx'
import RecipePhotoPicker from './RecipePhotoPicker.jsx'
import { nutritionTotals } from '../utils/mealNutrition.js'
import { validateRecipe, recipePayload, personalRecipeMeal, recipePerPortion, validateRecipePhoto, RECIPE_CATEGORIES } from '../utils/personalRecipes.js'

import useNutritionFavorites from '../hooks/useNutritionFavorites.js'
import './PersonalRecipes.css'
import './RecipeExperience.css'
import { RecipeSearch, RecipeUiIcon, RecipeWorkspaceDialog } from './NutritionRecipeUi.jsx'

export default function PersonalRecipes({ catalog, onAdd, disabled }) {
  const [result, setResult] = useState({ loading: true, recipes: [], error: '' })
  const [reload, setReload] = useState(0)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [category,setCategory]=useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const favorites = useNutritionFavorites()
  const [photoFile, setPhotoFile] = useState(null)
  const nameInput = useRef(null)
  const createButton = useRef(null)
  const lock = useRef(false)
  const formOpen = Boolean(form)
  const editingId = form?.id
  const errorText = error => error instanceof TypeError ? 'Le serveur est inaccessible. Réessayez dans un instant.' : error.message
  useEffect(() => {
    const controller = new AbortController()
    getApi('/me/recipes', controller.signal).then(recipes => {
      if (!controller.signal.aborted) setResult({ loading: false, recipes, error: '' })
    }).catch(error => { if (!controller.signal.aborted) setResult({ loading: false, recipes: [], error: errorText(error) }) })
    return () => controller.abort()
  }, [reload])
  useEffect(() => { if (formOpen) nameInput.current?.focus() }, [editingId, formOpen])
  function edit(recipe) {
    setPhotoFile(null)
    setForm(recipe ? { ...recipe, description: recipe.description ?? '', category: recipe.category ?? '', minutes: recipe.minutes ?? '', foods: recipe.foods.map(food => ({ ...food })) } : { name: '', portions: 2, foods: [], instructions: '', description: '', category: '', minutes: '' })
    setErrors({}); setActionError(null); setMessage('')
  }
  function change(key, value) {
    setForm(previous => ({ ...previous, [key]: value }))
    setErrors(previous => ({ ...previous, [key]: undefined })); setActionError(null)
  }
  function close() { setForm(null); setPhotoFile(null); requestAnimationFrame(() => createButton.current?.focus()) }
  async function save(event) {
    event.preventDefault()
    if (lock.current) return
    const next = validateRecipe(form); setErrors(next); setActionError(null)
    const photoError = validateRecipePhoto(photoFile)
    if (photoError) { next.photo = photoError; setErrors({ ...next }) }
    if (Object.keys(next).length) {
      const firstField = event.currentTarget.querySelector(`[name="${Object.keys(next)[0]}"]`) ?? event.currentTarget.querySelector('input[type="search"]')
      firstField?.focus()
      return
    }
    lock.current = true; setSaving(true)
    try {
      let recipe = await writeApi(`/me/recipes${form.id ? `/${form.id}` : ''}`, recipePayload(form), form.id ? 'PUT' : 'POST')
      // Keep the new ID and snapshots if the subsequent photo upload fails.
      setForm(recipe)
      setResult(previous => ({ ...previous, recipes: [recipe, ...previous.recipes.filter(entry => entry.id !== recipe.id)] }))
      if (photoFile) {
        try {
          const photo = await uploadPhoto(`/me/recipes/${recipe.id}/photo`, photoFile)
          recipe = { ...recipe, photoVersion: photo.photoVersion }
        } catch (error) {
          const text = error.status === 400 ? 'Photo refusée : utilisez une image JPG ou PNG valide, de 5 Mo et 24 mégapixels maximum.' : errorText(error)
          setActionError({ id: 'form', text: `La recette est enregistrée, mais la photo n’a pas été ajoutée. ${text} Vous pouvez réessayer sans créer de doublon.` })
          return
        }
      }
      setResult(previous => ({ ...previous, recipes: [recipe, ...previous.recipes.filter(entry => entry.id !== recipe.id)] }))
      close(); setMessage('Recette enregistrée. Elle peut être ajoutée à votre journal.'); setQuery('')
    } catch (error) { setActionError({ id: 'form', text: errorText(error) }) }
    finally { lock.current = false; setSaving(false) }
  }
  async function remove(recipe) {
    if (lock.current || !window.confirm(`Supprimer la recette « ${recipe.name} » ? Les repas déjà enregistrés seront conservés.`)) return
    lock.current = true; setSaving(true); setActionError(null); setMessage('')
    try {
      await writeApi(`/me/recipes/${recipe.id}`, undefined, 'DELETE')
      setResult(previous => ({ ...previous, recipes: previous.recipes.filter(entry => entry.id !== recipe.id) }))
      setMessage('Recette supprimée. Les repas du journal sont conservés.'); window.dispatchEvent(new Event('nutrition-favorites-changed')); favorites.reload(); createButton.current?.focus()
    } catch (error) { setActionError({ id: recipe.id, text: errorText(error) }) }
    finally { lock.current = false; setSaving(false) }
  }
  const filtered = result.recipes.filter(recipe => recipe.name.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .includes(query.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()) && (!onlyFavorites || favorites.favorites.includes(`personal-${recipe.id}`)) && (!category || recipe.category===category))
  return <section className="personal-recipes" aria-labelledby="personal-recipes-title">
    <header className="personal-book-heading"><div><p className="nutrition-kicker">VOTRE CARNET PRIVÉ</p><h3 id="personal-recipes-title">Mon livre de recettes</h3><p>Vos idées, vos ingrédients, vos créations. Une cuisine qui vous ressemble.</p><span className="personal-book-count">{result.loading ? 'Chargement…' : `${result.recipes.length} recette${result.recipes.length>1?'s':''} personnelle${result.recipes.length>1?'s':''}`}</span></div><button ref={createButton} className="profile-save-button" type="button" disabled={disabled || saving || Boolean(form) || !catalog.length} onClick={()=>edit()}>Créer ma recette<RecipeUiIcon name="recipes" /></button></header>
    <div className="personal-book-controls"><RecipeSearch id="personal-recipe-search" label="Rechercher dans mon livre" value={query} onChange={setQuery} placeholder="Retrouver une de vos recettes…" /><button type="button" className="recipe-filter-toggle" aria-pressed={onlyFavorites} onClick={()=>setOnlyFavorites(value=>!value)}><RecipeUiIcon name="favorite" />Mes favoris</button><label className="personal-category-filter">Catégorie<select value={category} onChange={event=>setCategory(event.target.value)}><option value="">Toutes les catégories</option>{RECIPE_CATEGORIES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>
    {favorites.error && <div className="personal-favorites-error"><p className="profile-message profile-message-error" role="alert">{favorites.error}</p><button className="profile-cancel-button" type="button" onClick={favorites.reload}>Réessayer les favoris</button></div>}
    {message && <p className="profile-message profile-message-success" role="status">{message}</p>}
    {result.loading ? <p role="status">Chargement des recettes…</p> : result.error ? <div><p className="profile-message profile-message-error" role="alert">{result.error}</p>
      <button className="profile-cancel-button" type="button" onClick={() => { setResult(previous => ({ ...previous, loading: true })); setReload(value => value + 1) }}>Réessayer</button></div>
      : <>
        {!result.recipes.length && <div className="nutrition-personal-empty personal-book-empty"><span className="personal-empty-icon"><RecipeUiIcon name="recipes" /></span><div><span className="nutrition-kicker">UNE PAGE À ÉCRIRE</span><h4>Votre prochaine recette commence ici.</h4><p className="nutrition-empty">Ajoutez vos ingrédients, vos portions et, si vous le souhaitez, une photo. Vos recettes restent privées.</p><button className="profile-save-button" type="button" disabled={disabled || saving || Boolean(form) || !catalog.length} onClick={()=>edit()}>Créer ma première recette</button></div></div>}
        {!!result.recipes.length && !filtered.length && <p className="nutrition-empty">{onlyFavorites ? 'Aucune recette personnelle favorite ne correspond. Ajoutez une recette aux favoris avec le bouton cœur.' : 'Aucune recette ne correspond à cette recherche.'}</p>}
        <div className="recipe-grid personal-recipe-grid">{filtered.map(recipe => <article className="recipe-card personal-recipe-card" key={recipe.id} aria-labelledby={`personal-recipe-${recipe.id}`}>
          <RecipePhoto recipeId={`personal-${recipe.id}`} src={recipe.photoVersion > 0 ? apiResourceUrl(`/me/recipes/${recipe.id}/photo?v=${recipe.photoVersion}`) : undefined} /><div className="recipe-card-body"><span className="recipe-universe-icon" aria-hidden="true"><RecipeUiIcon name="recipes" /></span><div className="personal-recipe-heading"><header><h4 id={`personal-recipe-${recipe.id}`}>{recipe.name}</h4><span>{recipe.portions} portion(s) préparée(s)</span></header><button className="profile-cancel-button personal-favorite-button" type="button" aria-pressed={favorites.favorites.includes(`personal-${recipe.id}`)} aria-label={`${favorites.favorites.includes(`personal-${recipe.id}`) ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${recipe.name}`} disabled={disabled || favorites.loading || Boolean(favorites.busy)} onClick={() => favorites.toggle(`personal-${recipe.id}`)}><svg viewBox="0 0 24 24" fill={favorites.favorites.includes(`personal-${recipe.id}`) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg></button></div>
          {(recipe.category || recipe.minutes) && <p className="personal-recipe-meta">{RECIPE_CATEGORIES.find(([key]) => key === recipe.category)?.[1]}{recipe.category && recipe.minutes ? ' · ' : ''}{recipe.minutes ? `${recipe.minutes} min` : ''}</p>}
          {recipe.description && <p className="nutrition-empty">{recipe.description}</p>}
          <p className="nutrition-empty">Valeurs par portion</p><NutritionValues totals={recipe.perPortion} title={`Par portion de ${recipe.name}`} />
          <details><summary>Voir la recette</summary><ul>{recipe.foods.map((food, i) => <li key={i}>{food.name} · {food.grams} g pour le plat</li>)}</ul>
            {recipe.instructions && <p className="personal-recipe-instructions">{recipe.instructions}</p>}</details>
          <div className="recipe-card-footer"><div className="nutrition-actions"><button className="profile-cancel-button" type="button" disabled={disabled || saving || Boolean(form)} onClick={() => edit(recipe)}>Modifier</button>
            <button className="profile-cancel-button nutrition-delete-button" type="button" disabled={disabled || saving || Boolean(form)} onClick={() => remove(recipe)}>Supprimer</button></div>
          <button className="profile-save-button" type="button" disabled={disabled || saving || Boolean(form)} onClick={() => onAdd(personalRecipeMeal(recipe))}>Ajouter à mon journal</button>
          </div>{actionError?.id === recipe.id && <p className="profile-message profile-message-error" role="alert">{actionError.text}</p>}</div>
        </article>)}</div>
      </>}
    {form && <RecipeWorkspaceDialog title={form.id ? 'Modifier ma recette' : 'Créer ma recette'} onClose={close} busy={saving} className="personal-book-editor"><form className="nutrition-form personal-recipe-form" noValidate onSubmit={save} aria-busy={saving}>
      <p className="nutrition-empty">Les quantités décrivent le plat entier ; les valeurs par portion se mettent à jour automatiquement. Votre recette et sa photo restent privées.</p>
      <RecipePhotoPicker file={photoFile} currentSrc={form.photoVersion > 0 ? apiResourceUrl(`/me/recipes/${form.id}/photo?v=${form.photoVersion}`) : null}
        disabled={saving} error={errors.photo} onChange={file => { setPhotoFile(file); setErrors(previous => ({ ...previous, photo: validateRecipePhoto(file) })); setActionError(null) }} />
      <div className="profile-fields"><div className="profile-field"><label htmlFor="personal-recipe-name">Nom de la recette (obligatoire)</label>
        <span className="profile-input-wrap"><input ref={nameInput} id="personal-recipe-name" name="name" maxLength={120} required value={form.name} disabled={saving}
          aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'personal-name-error' : undefined} onChange={event => change('name', event.target.value)} /></span>
        {errors.name && <span className="profile-field-error" id="personal-name-error" role="alert">{errors.name}</span>}</div>
      <div className="profile-field"><label htmlFor="personal-recipe-portions">Portions préparées</label>
        <span className="profile-input-wrap"><input id="personal-recipe-portions" name="portions" type="number" min="0.01" max="20" step="0.01" value={form.portions} disabled={saving}
          aria-invalid={Boolean(errors.portions)} aria-describedby={errors.portions ? 'personal-portions-error' : undefined} onChange={event => change('portions', event.target.value)} /></span>
        {errors.portions && <span className="profile-field-error" id="personal-portions-error" role="alert">{errors.portions}</span>}</div>
      </div><div className="profile-fields"><div className="profile-field"><label htmlFor="personal-recipe-category">Catégorie (facultatif)</label><span className="profile-input-wrap"><select id="personal-recipe-category" name="category" value={form.category ?? ''} disabled={saving} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'personal-category-error' : undefined} onChange={event => change('category', event.target.value)}><option value="">Non renseignée</option>{RECIPE_CATEGORIES.map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></span>{errors.category && <p className="profile-field-error" id="personal-category-error" role="alert">{errors.category}</p>}</div><div className="profile-field"><label htmlFor="personal-recipe-minutes">Durée de préparation en minutes (facultatif)</label><span className="profile-input-wrap"><input id="personal-recipe-minutes" name="minutes" type="number" min="1" max="1440" step="1" value={form.minutes ?? ''} disabled={saving} aria-invalid={Boolean(errors.minutes)} aria-describedby={errors.minutes ? 'personal-minutes-error' : undefined} onChange={event => change('minutes', event.target.value)} /></span>{errors.minutes && <p className="profile-field-error" id="personal-minutes-error" role="alert">{errors.minutes}</p>}</div></div>
      <label className="profile-field" htmlFor="personal-recipe-description">Description (facultatif)<span className="profile-input-wrap"><textarea id="personal-recipe-description" name="description" rows={2} maxLength={500} value={form.description ?? ''} disabled={saving} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'personal-description-error' : undefined} onChange={event => change('description', event.target.value)} /></span></label>{errors.description && <p className="profile-field-error" id="personal-description-error" role="alert">{errors.description}</p>}
      <MealFoods idPrefix="personal-" foods={form.foods} catalog={catalog} errors={errors} disabled={saving} onChange={foods => { change('foods', foods); setErrors({}) }} />
      <label className="profile-field" htmlFor="personal-recipe-instructions">Étapes de préparation (facultatif)
        <span className="profile-input-wrap"><textarea id="personal-recipe-instructions" name="instructions" rows={4} maxLength={3000} value={form.instructions} disabled={saving}
          onChange={event => change('instructions', event.target.value)} /></span></label>
      <section className="nutrition-preview" aria-label="Valeurs de la recette"><div><h3>Total du plat</h3><NutritionValues totals={nutritionTotals(form.foods)} title="Total de la recette" /></div>
        <div><h3>Par portion</h3><NutritionValues totals={recipePerPortion(form.foods, form.portions)} title="Valeurs pour une portion" /></div></section>
      {actionError?.id === 'form' && <p className="profile-message profile-message-error" role="alert">{actionError.text}</p>}
      <div className="nutrition-actions"><button className="profile-save-button" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer la recette'}</button>
        <button className="profile-cancel-button" type="button" disabled={saving} onClick={close}>Annuler</button></div>
    </form></RecipeWorkspaceDialog>}
  </section>
}
