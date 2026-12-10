import { useEffect, useState } from 'react'
import { getApi } from '../api.js'
import { readHealthDescription } from '../utils/healthDescription.js'
import './HealthRecord.css'
import './HealthPremium.css'

const labels = { calories: 'Calories', protein: 'Protéines', carbs: 'Glucides', fat: 'Lipides' }
const format = value => value == null ? 'Non renseigné' : new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value)
export default function CoachHealthView({ selectedMemberId = null }) {
  const embedded = selectedMemberId != null
  const [members, setMembers] = useState([])
  const [selection, setSelection] = useState('')
  const memberId = embedded ? String(selectedMemberId) : selection
  const [result, setResult] = useState({ id: '', record: null, error: '' })
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (embedded) return
    const controller = new AbortController()
    getApi('/coach/health/members', controller.signal).then(data => { if (!controller.signal.aborted) { setMembers(data); setError('') } }).catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [retry, embedded])
  useEffect(() => {
    if (!memberId) return
    const controller = new AbortController()
    getApi(`/coach/health/members/${memberId}`, controller.signal).then(data => { if (!controller.signal.aborted) setResult({ id: memberId, revision: retry, record: data, error: '' }) }).catch(err => { if (!controller.signal.aborted) setResult({ id: memberId, revision: retry, record: null, error: err.message }) })
    return () => controller.abort()
  }, [memberId, retry])
  const record = result.id === memberId && result.revision === retry ? result.record : null
  return <section className={`health-record health-premium${embedded ? ' health-coach-embedded' : ''}`} aria-label="Consultation coach des informations partagées"><h2>Informations partagées · Lecture seule</h2><p className="health-hint">Uniquement les informations autorisées par votre adhérent actuellement rattaché.</p>
    {!embedded && <label className="health-coach-selector" htmlFor="health-coach-member">Adhérent rattaché<select id="health-coach-member" value={memberId} onChange={event => { setResult({ id: '', record: null, error: '' }); setSelection(event.target.value) }}><option value="">Choisir un adhérent</option>{members.map(member => <option key={member.id} value={member.id}>{member.displayName}</option>)}</select></label>}
    {!embedded && !members.length && !error && <p>Aucun adhérent disponible.</p>}
    {(error || result.id === memberId && result.revision === retry && result.error) && <p role="alert">{error || result.error}</p>}
    <button className="profile-cancel-button" type="button" onClick={() => setRetry(value => value + 1)}>Actualiser les autorisations</button>
    {memberId && !record && !result.error && <p role="status">Chargement…</p>}
    {record && <div className="health-sharing-columns"><section className="health-sharing-card"><h3>Informations médicales partagées</h3>
      {Object.entries(record.measurements).map(([key, value]) => <p key={key}>{key === 'heightCm' ? 'Taille' : 'Poids'} : {format(value)} {key === 'heightCm' ? 'cm' : 'kg'}</p>)}
      {record.bmi != null && <p>IMC : {format(record.bmi)} · Indicateur général, sans diagnostic</p>}
      {record.items.map(item => { const fields = readHealthDescription(item.category, item.description); return <article key={item.id}><h4>{fields.free ? item.description : fields.name}</h4><p style={{ whiteSpace: 'pre-line' }}>{item.description}</p></article> })}
      {!Object.keys(record.measurements).length && !record.items.length && <p>Aucune information médicale partagée.</p>}
    </section><section className="health-sharing-card"><h3>Informations nutritionnelles partagées</h3>
      {!record.nutrition.length && <p>Aucun indicateur nutritionnel partagé.</p>}
      {record.nutrition.map(day => <div className="health-coach-day" key={day.date}><time dateTime={day.date}>{day.date.split('-').reverse().join('/')}</time><ul className="health-coach-metrics">{Object.entries(day.totals).map(([key, metric]) => <li key={key}>{labels[key]} : {format(metric.value)} {key === 'calories' ? 'kcal' : 'g'}{metric.partial && ' · Total partiel'}</li>)}</ul></div>)}
      {!!Object.keys(record.goals).length && <><h4>Objectifs autorisés</h4>{Object.entries(record.goals).map(([key, value]) => <p key={key}>{labels[key]} : {format(value)} {key === 'calories' ? 'kcal' : 'g'}</p>)}</>}
    </section></div>}
  </section>
}
