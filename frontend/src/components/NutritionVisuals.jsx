import { NUTRIENTS } from '../utils/mealNutrition.js'
import { macroEnergy } from '../utils/nutritionPresentation.js'

const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
export function NutritionIcon({ name = 'calories' }) {
  const paths = { calories: 'M12 3c1 5 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 1 4 2 4 2-2 2-5 1-9Z', protein: 'M5 8v8m14-8v8M2 10v4m20-4v4M5 12h14', carbs: 'M12 3v18m0-14c-5 0-5-4-5-4s5 0 5 4Zm0 5c5 0 5-4 5-4s-5 0-5 4Zm0 5c-5 0-5-4-5-4s5 0 5 4Z', fat: 'M12 3s-6 7-6 12a6 6 0 0 0 12 0c0-5-6-12-6-12Z', journal: 'M5 4h14v17H5ZM8 2v4m8-4v4M8 10h8m-8 4h5', recipes: 'M7 12a4 4 0 1 1-2-7 4 4 0 0 1 7-1 4 4 0 0 1 7 1 4 4 0 1 1-2 7v8H7Zm0 4h10', history: 'M4 20V12m6 8V7m6 13V4m5 16H2', personal: 'M5 3h14v18l-7-4-7 4Z' }
  return <svg className="nutrition-ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] ?? paths.recipes} /></svg>
}

export function NutritionBanner({ title, accent, description, photo = 'poulet-riz-courgette.webp', eyebrow = 'FITNESS FRANCHISE · NUTRITION' }) {
  return <header className="nutrition-editorial-banner">
    <img src={photo.startsWith('/') ? photo : `/images/recipes/${photo}`} alt="" decoding="async" />
    <div><p className="nutrition-kicker">{eyebrow}</p><h2>{title} <em>{accent}</em></h2><p>{description}</p></div>
  </header>
}

export function NutritionRing({ value, goal, label = 'Calories consommées', partial = false }) {
  const fraction = value != null && goal > 0 ? Math.min(value / goal, 1) : 0
  return <div className="nutrition-ring" aria-label={`${label} : ${value == null ? 'Non renseigné' : `${format.format(value)} kcal`}${partial ? ', total partiel' : ''}${goal > 0 ? ` sur ${format.format(goal)} kcal` : ''}`}>
    <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="68" /><circle style={{ visibility: fraction > 0 ? 'visible' : 'hidden' }} className="nutrition-ring-fill" cx="80" cy="80" r="68" pathLength="100" strokeDasharray={`${fraction * 100} 100`} /></svg>
    <div><NutritionIcon /><strong>{value == null ? '—' : format.format(value)}</strong>{' '}<span>kcal{goal > 0 && ` / ${format.format(goal)}`}</span>{partial && <small>Total partiel</small>}</div>
  </div>
}

export function DailyNutrition({ totals, goals }) {
  return <div className="nutrition-daily-visual"><NutritionRing value={totals.calories.value} partial={totals.calories.partial} goal={goals?.calories} /><div className="nutrition-macro-bars">{NUTRIENTS.slice(1).map(([key, label, unit]) => <div key={key} data-nutrient={key}>
    <header><span><NutritionIcon name={key} />{label}</span><strong>{totals[key].value == null ? 'Non renseigné' : `${format.format(totals[key].value)} ${unit}`}{goals?.[key] != null && ` / ${format.format(goals[key])} ${unit}`}</strong></header>
    {goals?.[key] > 0 && totals[key].value != null && <progress max={goals[key]} value={Math.min(goals[key], totals[key].value)} aria-label={`${label} par rapport à votre objectif`} />}
    {totals[key].partial && <small>Total partiel</small>}
  </div>)}</div></div>
}

export function MacroDistribution({ values, title = 'Répartition énergétique' }) {
  const energy = macroEnergy(values)
  return <section className="nutrition-energy" aria-label={title}><h4>{title}</h4>{energy.complete ? <div className="nutrition-energy-content"><div className="nutrition-energy-donut" style={{ background: `conic-gradient(#B58BFF 0 ${energy.protein}%, #FF9B42 ${energy.protein}% ${energy.protein + energy.carbs}%, #55D8CD ${energy.protein + energy.carbs}% 100%)` }} aria-hidden="true"><span>{format.format(energy.total)}<small>kcal · macros</small></span></div><ul>{NUTRIENTS.slice(1).map(([key, label]) => <li key={key} data-nutrient={key}><span>{label}</span><strong>{format.format(energy[key])} %</strong></li>)}</ul></div> : <p className="nutrition-empty">{energy.total === 0 && energy.completeValues ? 'Apport énergétique des macronutriments : 0 kcal.' : 'Répartition non disponible : renseignez les trois macronutriments. Les données partielles ne sont pas extrapolées.'}</p>}<p className="nutrition-empty">Protéines et glucides : 4 kcal/g · Lipides : 9 kcal/g. Ce calcul peut différer des calories de référence.</p></section>
}
