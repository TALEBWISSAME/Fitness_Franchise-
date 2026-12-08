import { useEffect, useRef, useState } from 'react'
import { getApi, writeApi } from '../api.js'
import { NUTRIENTS } from '../utils/mealNutrition.js'
import { goalsPayload, historyGeometry, validateNutritionGoals } from '../utils/nutritionInsights.js'
import './NutritionInsights.css'
import { MacroDistribution, NutritionIcon } from './NutritionVisuals.jsx'

const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const empty = () => Object.fromEntries(NUTRIENTS.map(([key]) => [key, null]))
const shortDate = date => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))

export function NutritionGoals({ totals, onValues }) {
  const [values, setValues] = useState(empty)
  const [draft, setDraft] = useState(empty)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const goalDialog = useRef(null)
  const goalOpened = useRef(false)
  const first = useRef(null)
  const edit = useRef(null)
  const lock = useRef(false)
  useEffect(() => {
    const controller = new AbortController()
    getApi('/me/nutrition/goals', controller.signal).then(data => { setValues(data); onValues?.(data); setLoaded(true); setError('') })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [retry, onValues])
  useEffect(() => {
    if (!editing) {
      if (goalOpened.current) { edit.current?.focus({ preventScroll: true }); goalOpened.current = false }
      return
    }
    const element = goalDialog.current
    goalOpened.current = true
    element.showModal(); first.current?.focus()
    return () => element.close()
  }, [editing])
  async function save(event) {
    event.preventDefault()
    const invalid = validateNutritionGoals(draft)
    setErrors(invalid)
    if (Object.keys(invalid).length) { event.currentTarget.querySelector(`#goal-${Object.keys(invalid)[0]}`)?.focus(); return }
    await change(() => writeApi('/me/nutrition/goals', goalsPayload(draft), 'PUT'), 'Objectifs enregistrés.')
  }
  async function change(action, success) {
    if (lock.current) return
    lock.current = true; setBusy(true); setError(''); setMessage('')
    try { const data = await action(); setValues(data ?? empty()); onValues?.(data ?? empty()); setEditing(false); setMessage(success); requestAnimationFrame(() => edit.current?.focus()) }
    catch (err) { setError(err.message) }
    finally { lock.current = false; setBusy(false) }
  }
  const configured = NUTRIENTS.some(([key]) => values[key] != null)
  return <section className="nutrition-goals" aria-labelledby="nutrition-goals-title" aria-busy={busy}>
    <header className="nutrition-heading"><h3 id="nutrition-goals-title">Mes objectifs</h3>{loaded && !editing && <button ref={edit} className="profile-cancel-button" type="button" onClick={() => { setDraft(values); setErrors({}); setMessage(''); setEditing(true) }}>{configured ? 'Modifier' : 'Configurer'}</button>}</header>
    {!loaded && !error && <p className="nutrition-empty" role="status">Chargement des objectifs…</p>}
    {loaded && !editing && !configured && <p className="nutrition-empty">Facultatif : définissez vos propres repères quotidiens. Aucun objectif n’est imposé.</p>}
    {!editing && configured && <div className="nutrition-goal-list">{NUTRIENTS.filter(([key]) => values[key] != null).map(([key, label, unit]) => {
      const actual = totals[key].value, partial = totals[key].partial
      return <div key={key}><div><span>{label}</span><strong>{actual == null ? 'Non renseigné' : `${format.format(actual)}${partial ? ' (partiel)' : ''}`} / {format.format(values[key])} {unit}</strong></div>
        {actual != null && <progress max={Number(values[key])} value={Math.min(Number(actual), Number(values[key]))} aria-label={`${label} : ${format.format(actual)} sur ${format.format(values[key])} ${unit}${partial ? ', total partiel' : ''}`} />}
        {actual > Number(values[key]) && <small>Votre apport dépasse le repère choisi.</small>}</div>
    })}</div>}
    {editing && <dialog ref={goalDialog} className="nutrition-goal-dialog" aria-labelledby="nutrition-goal-dialog-title" onCancel={event => { event.preventDefault(); if (!busy) setEditing(false) }}><header className="nutrition-goal-dialog-heading"><p className="nutrition-kicker">VOS REPÈRES, VOTRE CHOIX</p><h2 id="nutrition-goal-dialog-title">Configuration des objectifs <em>nutritionnels</em></h2><p className="nutrition-empty">Définissez volontairement vos propres apports. Aucun objectif n’est une recommandation médicale.</p></header><form className="nutrition-goal-form" noValidate onSubmit={save}>
      <p className="nutrition-empty">Ces repères sont personnels. Laissez un champ vide pour le désactiver.</p>
      <div className="nutrition-goal-editor"><div className="profile-fields">{NUTRIENTS.map(([key, label, unit], index) => <label className="profile-field" key={key} htmlFor={`goal-${key}`}>{label} ({unit})<span className="profile-input-wrap"><input id={`goal-${key}`} ref={index === 0 ? first : undefined} type="number" min="0.01" max="100000" step="0.01" value={draft[key] ?? ''} disabled={busy} onChange={event => { setDraft(previous => ({ ...previous, [key]: event.target.value })); setErrors(previous => ({ ...previous, [key]: undefined })) }} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `goal-${key}-error` : undefined} /></span><input className="nutrition-goal-slider" type="range" min="0" max={Math.max(key === 'calories' ? 5000 : 500, Number(draft[key]) || 0)} step="1" value={draft[key] || 0} disabled={busy} aria-label={`Ajuster ${label.toLocaleLowerCase('fr')}`} onChange={event => { setDraft(previous => ({ ...previous, [key]: Number(event.target.value) === 0 ? null : event.target.value })); setErrors(previous => ({ ...previous, [key]: undefined })) }} />{errors[key] && <span id={`goal-${key}-error`} className="profile-field-error" role="alert">{errors[key]}</span>}</label>)}</div><aside className="nutrition-goal-live"><h3>Aperçu de vos objectifs</h3><div className="nutrition-goal-calories"><NutritionIcon /><strong>{draft.calories == null || draft.calories === '' ? 'Non renseigné' : format.format(Number(draft.calories))}</strong><span>kcal / jour</span></div><MacroDistribution values={draft} /></aside></div>
      <div className="nutrition-actions"><button className="profile-save-button" disabled={busy}>Enregistrer les objectifs</button><button className="profile-cancel-button" type="button" disabled={busy} onClick={() => { setEditing(false); requestAnimationFrame(() => edit.current?.focus()) }}>Annuler</button></div>
      {configured && <button className="profile-cancel-button nutrition-delete-button" type="button" disabled={busy} onClick={() => { if (window.confirm('Désactiver tous vos objectifs nutritionnels ?')) change(() => writeApi('/me/nutrition/goals/reset', {}), 'Objectifs désactivés.') }}>Désactiver les objectifs</button>}
      {error && <p className="profile-message profile-message-error" role="alert">{error}</p>}
    </form></dialog>}
    {!editing && error && <div><p className="profile-message profile-message-error" role="alert">{error}</p>{!loaded && <button className="profile-cancel-button" type="button" onClick={() => setRetry(value => value + 1)}>Réessayer les objectifs</button>}</div>}
    {message && <p className="profile-message profile-message-success" role="status">{message}</p>}
  </section>
}

export function NutritionHistory({ date, reload, goals }) {
  const [result, setResult] = useState({ data: null, error: '', key: null })
  const [nutrient, setNutrient] = useState('calories')
  const [retry, setRetry] = useState(0)
  const requestKey = `${date}:${reload}:${retry}`
  useEffect(() => {
    const controller = new AbortController()
    getApi(`/me/nutrition/history?end=${date}`, controller.signal).then(data => { if (!controller.signal.aborted) setResult({ data, error: '', key: requestKey }) })
      .catch(err => { if (!controller.signal.aborted) setResult({ data: null, error: err.message, key: requestKey }) })
    return () => controller.abort()
  }, [date, requestKey])
  const [, label, unit] = NUTRIENTS.find(([key]) => key === nutrient)
  const loading = result.key !== requestKey
  const data = loading ? null : result.data, days = data ? historyGeometry(data.days, nutrient) : []
  return <section className="nutrition-history" aria-labelledby="nutrition-history-title" aria-busy={loading}>
    <header className="nutrition-heading"><div><h3 id="nutrition-history-title">Mon évolution nutritionnelle</h3><p className="nutrition-empty">Les sept jours se terminant à la date sélectionnée.</p></div><label className="profile-field" htmlFor="history-nutrient">Indicateur<span className="profile-input-wrap"><select id="history-nutrient" value={nutrient} onChange={event => setNutrient(event.target.value)}>{NUTRIENTS.map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></span></label></header>
    {loading && <p className="nutrition-state" role="status">Chargement de votre évolution…</p>}
    {!loading && result.error && <div className="nutrition-state"><p className="profile-message profile-message-error" role="alert">{result.error}</p><button className="profile-cancel-button" type="button" onClick={() => setRetry(value => value + 1)}>Réessayer l’historique</button></div>}
    {data && <>
      {!data.daysWithMeals && <p className="nutrition-state">Aucun repas enregistré sur cette période.</p>}
      <div className="nutrition-history-layout"><div className="nutrition-history-plot"><svg className="nutrition-history-chart" viewBox="0 0 480 190" role="img" aria-labelledby="nutrition-chart-title nutrition-chart-desc"><title id="nutrition-chart-title">{label} du {shortDate(data.start)} au {shortDate(data.end)}</title><desc id="nutrition-chart-desc">Valeurs consommées en {unit}. Le tableau suivant donne les valeurs exactes. Un tiret indique une valeur inconnue ou un jour sans repas.</desc><line x1="20" x2="465" y1="145" y2="145" />{days.map(day => <g key={day.date}>
        {day.height == null ? <text x={day.x + 16} y="136" textAnchor="middle">—</text> : <rect x={day.x} y={145 - Math.max(day.height, 2)} width="30" height={Math.max(day.height, 2)} rx="4" data-partial={day.totals[nutrient].partial}><title>{shortDate(day.date)} : {format.format(day.totals[nutrient].value)} {unit}{day.totals[nutrient].partial ? ', total partiel' : ''}</title></rect>}
        <text x={day.x + 15} y="170" textAnchor="middle">{shortDate(day.date)}</text></g>)}</svg>
      <p className="nutrition-history-average">Moyenne des jours renseignés : <strong>{data.average[nutrient].value == null ? 'Non renseignée' : `${format.format(data.average[nutrient].value)} ${unit}`}</strong>{data.average[nutrient].partial && ' · Partielle'}</p>
      <p className="nutrition-empty">Calculée sur {data.averageSampleDays[nutrient]} jour(s) avec une valeur connue ; les jours sans repas ne sont pas assimilés à zéro.</p>
      </div><aside className="nutrition-history-summary"><h4>Moyennes renseignées</h4>{NUTRIENTS.map(([key, title, metricUnit]) => <div key={key} data-nutrient={key}><NutritionIcon name={key} /><span>{title}</span><strong>{data.average[key].value == null ? 'Non renseignée' : `${format.format(data.average[key].value)} ${metricUnit}`}</strong>{data.average[key].partial && <small>Moyenne partielle</small>}{goals?.[key] != null && <small>Repère choisi : {format.format(goals[key])} {metricUnit} / jour{data.average[key].value != null && <progress max={Number(goals[key])} value={Math.min(goals[key], data.average[key].value)} aria-label={`${title} : moyenne par rapport à votre repère`} />}</small>}</div>)}</aside></div><MacroDistribution values={Object.fromEntries(NUTRIENTS.map(([key]) => [key, data.average[key].partial ? null : data.average[key].value]))} title="Répartition énergétique des moyennes renseignées" />
      <table className="nutrition-history-table"><caption>{label} consommés — détail des sept jours</caption><thead><tr><th scope="col">Date</th><th scope="col">Repas</th><th scope="col">{label}</th></tr></thead><tbody>{days.map(day => <tr key={day.date}><th scope="row">{shortDate(day.date)}</th><td>{day.mealCount}</td><td>{day.mealCount === 0 ? 'Aucun repas' : day.totals[nutrient].value == null ? 'Non renseigné' : `${format.format(day.totals[nutrient].value)} ${unit}${day.totals[nutrient].partial ? ' · Partiel' : ''}`}</td></tr>)}</tbody></table>
    </>}
  </section>
}
