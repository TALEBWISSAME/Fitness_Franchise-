import { useRef, useState } from 'react'
import { NUTRIENTS, nutritionTotals, catalogFood } from '../utils/mealNutrition.js'

const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const nutrientIcons = { calories: 'M12 3c1 5 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 1 4 2 4 2-2 2-5 1-9Z', protein: 'M5 8v8m14-8v8M2 10v4m20-4v4M5 12h14', carbs: 'M12 3v18m0-14c-5 0-5-4-5-4s5 0 5 4Zm0 5c5 0 5-4 5-4s-5 0-5 4Zm0 5c-5 0-5-4-5-4s5 0 5 4Z', fat: 'M12 3s-6 7-6 12a6 6 0 0 0 12 0c0-5-6-12-6-12Z' }
export function NutritionValues({ totals, title, icons = false }) {
  return <div className="nutrition-values" aria-label={title}>{NUTRIENTS.map(([key, label, unit]) => <div key={key}>
    {icons && <svg className="nutrition-nutrient-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={nutrientIcons[key]} /></svg>}
    <span>{label}</span><strong>{totals[key].value == null ? 'Non renseigné' : `${format.format(totals[key].value)} ${unit}`}</strong>
    {totals[key].partial && <small>Total partiel</small>}
  </div>)}</div>
}

export default function MealFoods({ foods, catalog, errors, onChange, disabled, idPrefix = '' }) {
  const [query,setQuery]=useState('')
  const [open,setOpen]=useState(false)
  const search=useRef(null)
  const results=useRef(null)
  const normalize=value=>value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const choices=catalog.filter(entry=>normalize(`${entry.name} ${entry.state ?? ''}`).includes(normalize(query.trim())))
  function add(entry) {
    onChange([...foods,catalogFood(entry,100)])
    setQuery('');setOpen(false)
    search.current?.focus()
  }
  return <section className="meal-food-editor" aria-label="Aliments du repas">
    <h3>Composition du plat</h3>
    <div className="nutrition-food-search-panel"><label className="profile-field meal-search-label" htmlFor={`${idPrefix}meal-food-search`}>Rechercher un aliment
      <span className="profile-input-wrap"><input ref={search} id={`${idPrefix}meal-food-search`} type="search" autoComplete="off" value={query}
        disabled={disabled || foods.length>=50} aria-controls={`${idPrefix}meal-food-results`} aria-expanded={open && Boolean(query.trim())}
        onFocus={()=>setOpen(true)} onChange={event=>{setQuery(event.target.value);setOpen(true)}}
        onKeyDown={event=>{
          if(event.key==='Escape') { event.preventDefault();setOpen(false) }
          if(event.key==='ArrowDown' && open && query.trim()) {event.preventDefault();results.current?.querySelector('button')?.focus()}
          if(event.key==='Enter' && open && query.trim()) {event.preventDefault();if(choices[0])add(choices[0])}
        }} placeholder="Ex. riz" /></span>
    </label>
    <div ref={results} id={`${idPrefix}meal-food-results`} className="meal-search-results" hidden={!open || !query.trim()} role="group" aria-label="Résultats du catalogue">
      {choices.length ? choices.map(entry=><button className="meal-search-result" key={entry.id} type="button" disabled={disabled}
        onClick={()=>add(entry)}><span>{entry.name}</span>{entry.state && <span className="food-state-badge">{entry.state}</span>}<span className="meal-search-add">Ajouter</span></button>)
        : <p className="nutrition-empty">Aucun aliment trouvé.</p>}
    </div>
    </div><div className="nutrition-food-composition-panel"><p className="nutrition-empty">Les grammes correspondent au plat entier, avant répartition entre les portions.</p>
    {!foods.length && <p className="nutrition-empty">Recherchez un aliment pour composer le plat. Les anciens repas peuvent conserver uniquement leur nom.</p>}
    {!!foods.length && <div className="compact-food-table" role="table" aria-label="Composition du plat entier">
      <div className="compact-food-table-head" role="row"><span role="columnheader">Aliment</span><span role="columnheader">Quantité pour le plat entier (g)</span>
        {NUTRIENTS.map(([key,label])=><span role="columnheader" key={key}>{label}</span>)}<span role="columnheader">Actions</span></div>
      {foods.map((food,index)=>{
        const totals=nutritionTotals([food]),name=food.name.replace(/\s*\((cru|cuit|sec)\)$/,''),state=food.name.match(/\((cru|cuit|sec)\)$/)?.[1]
        return <div className="compact-food-entry" role="row" key={index}>
          <div role="cell" className="compact-food-name"><strong>{name}</strong>{state && <span className="food-state-badge">{state}</span>}</div>
          <div role="cell" className="profile-field"><label className="compact-quantity-label" htmlFor={`${idPrefix}food-${index}-grams`}>Quantité pour le plat entier (g)</label>
            <span className="profile-input-wrap"><input id={`${idPrefix}food-${index}-grams`} name={`food-${index}-grams`} type="number" min="0.01" max="100000" step="0.01" required
              disabled={disabled} value={food.grams} onChange={event=>onChange(foods.map((entry,i)=>i===index?{...entry,grams:event.target.value}:entry))}
              aria-invalid={Boolean(errors[`food-${index}-grams`])} aria-describedby={errors[`food-${index}-grams`]?`${idPrefix}food-${index}-grams-error`:undefined}/></span>
            {errors[`food-${index}-grams`] && <p id={`${idPrefix}food-${index}-grams-error`} className="profile-field-error" role="alert">{errors[`food-${index}-grams`]}</p>}
            {errors[`food-${index}-foodId`] && <p className="profile-field-error" role="alert">{errors[`food-${index}-foodId`]}</p>}
          </div>
          {NUTRIENTS.map(([key,label,unit])=><div role="cell" className="compact-food-metric" key={key}><span>{label}</span>
            <strong>{totals[key].value==null?'Non renseigné':`${format.format(totals[key].value)} ${unit}`}</strong></div>)}
          <div role="cell" className="compact-food-actions"><button type="button" className="profile-cancel-button" disabled={disabled}
            aria-label={`Retirer ${food.name}`} onClick={()=>onChange(foods.filter((_,i)=>i!==index))}>Retirer</button></div>
          <details className="compact-food-details"><summary>Détails</summary><p>{food.source ?? 'Référence historique'}</p>
            {/^https?:\/\//.test(food.sourceUrl??'') && <a href={food.sourceUrl} target="_blank" rel="noreferrer">Consulter la source</a>}
            <NutritionValues totals={nutritionTotals([{...food,grams:100}])} title="Référence pour 100 g" />
          </details>
        </div>
      })}
    </div>}
    </div>{errors.foods && <p className="profile-field-error" role="alert">{errors.foods}</p>}
  </section>
}
