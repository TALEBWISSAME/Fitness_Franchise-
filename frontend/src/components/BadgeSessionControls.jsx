import { useEffect, useState } from 'react'
import { getApi, writeApi } from '../api.js'
import BadgeShowcase from './BadgeShowcase.jsx'
import BadgeCelebration from './BadgeCelebration.jsx'
import useBadgeCelebration from '../hooks/useBadgeCelebration.js'
import './SportBadges.css'

const statusLabels = { COMPLETED: 'Terminée', CANCELLED: 'Annulée', DELETED: 'Supprimée', NEEDS_CONFIRMATION: 'À reconfirmer après correction' }
export default function BadgeSessionControls({ programId = null, revision = '' }) {
  const [returnFocus, setReturnFocus] = useState(null)
  const [open, setOpen] = useState(false)
  const [data, setData] = useState({ sessions: [], activities: [], programs: [] })
  const [selected, setSelected] = useState([])
  const [program, setProgram] = useState(programId ? String(programId) : '')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [view, setView] = useState(null)
  const { celebration, observe, dismiss } = useBadgeCelebration()
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    Promise.all([getApi('/me/badges/sessions', controller.signal), getApi('/activities', controller.signal), getApi('/training/programs', controller.signal)]).then(([sessions, activities, programs]) => {
      if (!controller.signal.aborted) { setData({ sessions, activities, programs }); setReady(true); setError('') }
    }).catch(err => { if (!controller.signal.aborted) { setError(err.message); setReady(false) } })
    return () => controller.abort()
  }, [open, revision])
  async function mutate(path, body, method = 'POST') {
    if (busy) return
    const origin = document.activeElement
    setReturnFocus(origin)
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await writeApi(path, body, method)
      observe(result.before); observe(result.after)
      setData(previous => ({ ...previous, sessions: result.sessions })); setView(result.after)
      setMessage('Séance enregistrée. La progression et les récompenses ont été vérifiées par le serveur.')
      window.dispatchEvent(new Event('badges-updated'))
    } catch (err) { setError(err.message) }
    finally { setBusy(false); requestAnimationFrame(() => { if (origin?.isConnected && !origin.disabled) origin.focus({ preventScroll: true }) }) }
  }
  function complete(ids, pid) {
    if (!window.confirm('Confirmer que cette séance a réellement été effectuée ? Les sources sélectionnées décrivent une seule séance, pas plusieurs exercices indépendants.')) return
    mutate('/me/badges/sessions/complete', { activityIds: ids, programId: pid ? Number(pid) : null })
  }
  const sessions = data.sessions.filter(session => !programId || session.programIds.includes(programId))
  return <section className="badge-session-panel" aria-label="Validation des séances pour les badges">
    <h3>Confirmer une séance terminée</h3><p>Enregistrer une activité ou renseigner un exercice ne valide pas automatiquement toute une séance.</p>
    <button className="profile-cancel-button" type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? 'Fermer la validation des séances' : 'Ouvrir la validation des séances'}</button>
    {open && <><p>Sélectionnez les activités qui correspondent à un seul entraînement, puis confirmez. Un programme actuel représente une séance datée, comptée une seule fois.</p>
      {!programId && <label>Programme de cette même séance (facultatif)<select value={program} disabled={busy || !ready} onChange={event => setProgram(event.target.value)}><option value="">Aucun programme lié</option>{data.programs.map(item => <option key={item.id} value={item.id}>{item.title} · {item.scheduledDate}</option>)}</select></label>}
      <fieldset disabled={busy || !ready}><legend>Activités de cette séance</legend>{data.activities.map(item => <label key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={event => setSelected(previous => event.target.checked ? [...previous, item.id] : previous.filter(id => id !== item.id))} />{item.equipmentType} · {item.durationMinutes} min · {item.date.replace('T', ' ')}</label>)}{!data.activities.length && <p>Aucune activité enregistrée. Un programme complet peut être confirmé sans activité supplémentaire.</p>}</fieldset>
      <div className="badge-session-actions"><button className="profile-save-button" type="button" disabled={busy || !ready || !selected.length && !program} onClick={() => complete(selected, program)}>Confirmer la fin de cette séance</button></div>
      <ul className="badge-session-list">{sessions.map(session => <li key={session.id}><strong>Séance du {session.performedDate.split('-').reverse().join('/')} · {statusLabels[session.status]}</strong><p>{session.activityIds.length} activité(s) · {session.programIds.length} programme(s) · identifiant {session.id}</p><div className="badge-session-actions">
        {session.status !== 'COMPLETED' && <button className="profile-cancel-button" type="button" disabled={busy} onClick={() => complete(session.activityIds, session.programIds[0])}>Reconfirmer cette séance</button>}
        {session.status === 'COMPLETED' && <button className="profile-cancel-button" type="button" disabled={busy} onClick={() => { if (window.confirm('Annuler cette séance ? Elle ne comptera plus ; les trophées obtenus resteront acquis.')) mutate(`/me/badges/sessions/${session.id}/state`, { status: 'CANCELLED' }, 'PUT') }}>Annuler cette séance</button>}
        {session.status !== 'DELETED' && <button className="profile-cancel-button" type="button" disabled={busy} onClick={() => { if (window.confirm('Supprimer cette séance du suivi ? Les données sportives sources et les trophées historiques sont conservés.')) mutate(`/me/badges/sessions/${session.id}/state`, { status: 'DELETED' }, 'PUT') }}>Supprimer cette séance</button>}
      </div></li>)}</ul></>}
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {view && <button className="profile-cancel-button" type="button" onClick={() => setView(previous => ({ ...previous, show: !previous.show }))}>{view.show ? 'Masquer la collection' : 'Consulter mes récompenses'}</button>}
    {view?.show && <BadgeShowcase data={view} initialCollection />}
    {celebration && <BadgeCelebration key={celebration.id} celebration={celebration} onClose={dismiss} returnFocus={returnFocus} onCollection={() => setView(previous => ({ ...previous, show: true }))} />}
  </section>
}
