import { useState } from 'react'
import { writeApi } from '../api.js'
import { readHealthDescription } from '../utils/healthDescription.js'

const nutritionFields = [['calories', 'Calories consommées'], ['protein', 'Protéines consommées'], ['carbs', 'Glucides consommés'], ['fat', 'Lipides consommés'], ['goals', 'Objectifs nutritionnels'], ['history', 'Historique sur sept jours']]
export default function HealthSharingPanel({ record, state, error, onChange, onRetry }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failure, setFailure] = useState('')
  const enabled = state?.available && state.coach && !busy
  async function choose(kind, key, label, active) {
    if (!enabled) return
    if (!active && !window.confirm(`Partager « ${label} » avec ${state.coach.displayName} ? Une entrée médicale est transmise en entier, y compris ses précisions, sa note et sa date.`)) return
    const origin = document.activeElement
    setBusy(true); setMessage(''); setFailure('')
    try { onChange(await writeApi(`/me/health/sharing/${kind}/${key}`, { expectedCoachId: state.coach.id, shared: !active }, 'PUT')); setMessage(active ? 'Autorisation révoquée.' : 'Autorisation enregistrée.') }
    catch (err) { setFailure(err.status === 409 ? 'Le rattachement a changé. Rechargez les autorisations avant de confirmer.' : err.message) }
    finally { setBusy(false); requestAnimationFrame(() => { if (origin?.isConnected && !origin.disabled) origin.focus({ preventScroll: true }) }) }
  }
  function toggle(kind, key, label, active, missing = false) {
    return <div className="health-share-row" data-shared={Boolean(state) && active} key={`${kind}-${key}`}><span>{label}{missing && <small>Non renseigné</small>}</span><button type="button" role="switch" aria-checked={active} aria-label={`Partager ${label}`} disabled={!enabled || missing} onClick={() => choose(kind, key, label, active)}><span aria-hidden="true" /></button><small>{!state ? 'État non vérifié' : active ? 'Partagé' : 'Privé'}</small></div>
  }
  return <section className="health-sharing-panel" aria-label="Confidentialité et partage" aria-busy={busy}>
    <header className="health-coach-summary"><div><span className="health-eyebrow">VOTRE COACH RATTACHÉ</span><h3>{state ? state.coach?.displayName ?? 'Aucun coach rattaché' : error ? 'Coach non vérifiable' : 'Chargement du coach…'}</h3><p>{state ? state.coach ? 'Accès en lecture seule aux informations choisies.' : 'Le partage sera possible après un rattachement réel par l’équipe.' : 'Rechargez pour vérifier le rattachement et les autorisations.'}</p></div><span className="health-private">{state?.available ? 'Autorisations individuelles' : 'Partage indisponible'}</span></header>
    {!state && !error && <p role="status">Chargement des autorisations…</p>}
    {state && !state.available && <p className="health-hint">La protection du rattachement n’est pas encore active. Aucun accès coach n’est autorisé.</p>}
    {error && <p role="alert" className="profile-message profile-message-error">{error}</p>}
    {(error || failure) && <button className="profile-cancel-button" type="button" disabled={busy} onClick={onRetry}>Recharger les autorisations</button>}
    <div className="health-sharing-columns"><section className="health-sharing-card" data-sharing-kind="health"><header className="health-permission-heading"><span>VOTRE DOSSIER</span><h3>Données de santé</h3></header><p className="health-hint">Chaque entrée est partagée intégralement. Une modification médicale la rend de nouveau privée.</p>
      {toggle('measurements', 'heightCm', 'la taille', Boolean(state?.measurements.includes('heightCm')), record?.heightCm == null)}
      {toggle('measurements', 'weightKg', 'le poids', Boolean(state?.measurements.includes('weightKg')), record?.weightKg == null)}
      <p className="health-hint">L’IMC n’est accessible que si la taille et le poids sont tous deux partagés.</p>
      {(record?.items ?? []).map(item => { const fields = readHealthDescription(item.category, item.description); return toggle('items', item.id, fields.free ? item.description : fields.name, Boolean(state?.items.includes(item.id))) })}
      {!record?.items.length && <p className="health-hint">Aucune blessure, allergie ou limitation renseignée.</p>}
    </section><section className="health-sharing-card" data-sharing-kind="nutrition"><header className="health-permission-heading"><span>VOS APPORTS</span><h3>Données nutritionnelles</h3></header><p className="health-hint">Totaux consommés du jour à Paris. L’historique ajoute les six jours précédents, uniquement pour les indicateurs autorisés.</p>
      {nutritionFields.map(([key, label]) => toggle('nutrition', key, label, Boolean(state?.nutrition.includes(key))))}
      <p className="health-hint">Les objectifs exigent aussi l’autorisation de l’indicateur correspondant. Repas, ingrédients, recettes, photos privées et favoris ne sont jamais partagés.</p>
    </section><aside className="health-sharing-card health-privacy-note"><h3>Vos choix restent les vôtres</h3><p>Privé par défaut. Révocable à tout moment. Un changement de coach supprime les autorisations ; elles ne sont jamais transférées ni réactivées.</p><button className="profile-cancel-button health-delete-button" type="button" disabled={busy || !state} onClick={async () => {
      if (!window.confirm('Révoquer toutes les autorisations médicales et nutritionnelles ?')) return
      const origin = document.activeElement
      setBusy(true); setFailure(''); setMessage('')
      try { onChange(await writeApi('/me/health/sharing/revoke', {})); setMessage('Toutes les autorisations sont révoquées.') }
      catch (err) { setFailure(err.message) }
      finally { setBusy(false); requestAnimationFrame(() => { if (origin?.isConnected && !origin.disabled) origin.focus({ preventScroll: true }) }) }
    }}>Révoquer tous les partages</button></aside></div>
    {failure && <p className="profile-message profile-message-error" role="alert">{failure}</p>}
    {message && <p className="profile-message profile-message-success" role="status">{message}</p>}
  </section>
}
