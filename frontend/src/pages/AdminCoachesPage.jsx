import { useEffect, useRef, useState } from 'react'
import {
  createAdminCoach, readAdminCoaches, setAdminCoachBlocked, updateAdminCoach,
} from '../adminCoachesApi.js'
import AdminIcon from '../components/AdminIcon.jsx'
import './AdminMembersPage.css'
import './AdminCoachesPage.css'

const stats = [
  ['total', 'Total des coachs', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m5-4a4 4 0 0 1 0 8m5 10v-2a4 4 0 0 0-4-4'],
  ['active', 'Comptes actifs', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3 3 6-6'],
  ['blocked', 'Comptes bloqués', 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z'],
  ['recent', 'Nouveaux (30 jours)', 'M3 5h18v16H3zM7 2v6m10-6v6M3 10h18m-14 5 3 3 5-5'],
]
const personIcon = 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
const viewIcon = 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
const editIcon = 'm4 16 11-11 4 4L8 20H4zM13 7l4 4'
const moreIcon = 'M5 12h1m5 0h1m5 0h1'
const createIcon = 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4 7v6m-3-3h6'
const initialQuery = { search: '', status: 'ALL', page: 0 }
const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' })

function registrationDate(value) {
  return dateFormatter.format(new Date(value))
}

function CoachDialog({ selection, busy, error, onClose, onCreate, onSave, onBlock }) {
  const dialog = useRef(null)
  const { mode, coach } = selection
  const editing = mode === 'edit'
  const creating = mode === 'create'
  const blocking = mode === 'block'

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  function submit(event) {
    event.preventDefault()
    if (busy) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    if (creating) onCreate(values)
    else if (blocking) onBlock(coach)
    else onSave(coach, values)
  }

  return <dialog ref={dialog} className="admin-member-dialog" aria-labelledby="admin-coach-dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <h2 id="admin-coach-dialog-title">
      {creating ? 'Nouveau coach' : editing ? 'Modifier le coach' : blocking ? 'Bloquer le compte' : 'Fiche coach'}
    </h2>
    {!creating && <p>{coach.displayName} · {coach.email}</p>}
    {creating && <p>Une invitation sécurisée sera envoyée pour définir le mot de passe.</p>}
    {error && <p className="admin-members-error" role="alert">{error}</p>}
    {mode === 'view' ? <>
      <dl className="admin-member-details">
        <dt>Nom</dt><dd>{coach.lastName || 'Non renseigné'}</dd>
        <dt>Prénom</dt><dd>{coach.firstName || 'Non renseigné'}</dd>
        <dt>E-mail</dt><dd>{coach.email}</dd>
        <dt>Création</dt><dd>{registrationDate(coach.registeredAt)}</dd>
        <dt>Compte</dt><dd>{coach.blocked ? 'Bloqué' : 'Actif'}</dd>
      </dl>
      <button className="admin-members-button" type="button" onClick={onClose}>Fermer</button>
    </> : <form onSubmit={submit}>
      {blocking ? <p>Le coach perdra l’accès à son espace et ses anciennes sessions seront révoquées.</p>
        : <div className="admin-member-fields">
          <label>Prénom <input name="firstName" defaultValue={coach?.firstName ?? ''} maxLength={100} required /></label>
          <label>Nom <input name="lastName" defaultValue={coach?.lastName ?? ''} maxLength={100} required /></label>
          {creating && <label>E-mail <input name="email" type="email" autoComplete="email" maxLength={254} required /></label>}
        </div>}
      <div className="admin-member-dialog-actions">
        <button className="admin-members-button" type="button" onClick={onClose} disabled={busy}>Annuler</button>
        <button className="admin-members-button admin-members-primary" disabled={busy} type="submit">
          {creating ? 'Envoyer l’invitation' : blocking ? 'Confirmer le blocage' : 'Enregistrer'}
        </button>
      </div>
    </form>}
  </dialog>
}

export default function AdminCoachesPage() {
  const [query, setQuery] = useState(initialQuery)
  const [search, setSearch] = useState('')
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    readAdminCoaches(query, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ query, revision, data })
    }).catch(() => {
      if (!controller.signal.aborted) setState({ query, revision, error: 'Impossible de charger les coachs.' })
    })
    return () => controller.abort()
  }, [query, revision])

  const current = state?.query === query && state.revision === revision ? state : null
  const listing = current?.data
  const pageCount = listing ? Math.ceil(listing.matching / listing.pageSize) : 0
  const pages = Array.from(new Set([0, query.page - 1, query.page, query.page + 1, pageCount - 1]))
    .filter(page => page >= 0 && page < pageCount).sort((a, b) => a - b)

  function resetFilters() {
    setSearch('')
    setQuery({ ...initialQuery })
  }

  function select(mode, coach = null) {
    setFeedback(null)
    setDialog({ mode, coach })
  }

  async function mutate(action, message) {
    setBusy(true)
    setFeedback(null)
    try {
      await action()
      setDialog(null)
      setFeedback({ message })
      setRevision(value => value + 1)
    } catch (error) {
      const message = error.status === 409 ? 'Cette adresse e-mail est déjà utilisée.'
        : error.status === 400 ? 'Vérifiez les informations saisies.'
          : error.status === 503 ? 'L’invitation n’a pas pu être envoyée. Vérifiez le service e-mail.'
            : 'La modification a échoué. Réessayez.'
      setFeedback({ error: message })
    } finally { setBusy(false) }
  }

  return <section className="admin-members admin-coaches" aria-labelledby="admin-coaches-title">
    <dl className="admin-members-stats">
      {stats.map(([key, label, icon]) => <div key={key} data-stat={key}>
        <span className="admin-members-stat-icon"><AdminIcon path={icon} /></span>
        <dt>{label}</dt><dd>{listing ? listing.stats[key].toLocaleString('fr-FR') : '—'}</dd>
      </div>)}
    </dl>
    <form className="admin-members-filters" onSubmit={event => {
      event.preventDefault()
      setQuery(previous => ({ ...previous, search: search.trim(), page: 0 }))
    }}>
      <label>Rechercher un coach<input value={search} onChange={event => setSearch(event.target.value)}
        maxLength={255} placeholder="Nom, prénom ou e-mail" /></label>
      <button type="submit" className="admin-members-button admin-members-primary">Rechercher</button>
      <label>Statut<select value={query.status} onChange={event => setQuery({
        ...query, status: event.target.value, search: search.trim(), page: 0,
      })}>
        <option value="ALL">Tous les comptes</option><option value="ACTIVE">Actifs</option><option value="BLOCKED">Bloqués</option>
      </select></label>
      <button type="button" className="admin-members-button admin-members-reset" onClick={resetFilters}>
        <AdminIcon path="M20 8a8 8 0 1 0 0 8M20 3v5h-5" />Réinitialiser
      </button>
      <button type="button" className="admin-members-button admin-members-primary admin-coaches-create"
        onClick={() => select('create')}><AdminIcon path={createIcon} />Nouveau coach</button>
    </form>
    {feedback?.message && <p className="admin-members-success" role="status">{feedback.message}</p>}
    {feedback?.error && !dialog && <p className="admin-members-error" role="alert">{feedback.error}</p>}
    {!current && <p role="status">Chargement des coachs…</p>}
    {current?.error && <div role="alert"><p className="admin-members-error">{current.error}</p>
      <button type="button" className="admin-members-button" onClick={() => setRevision(value => value + 1)}>Réessayer</button></div>}
    {listing && <>
      {listing.coaches.length === 0 ? <p role="status">Aucun coach ne correspond à la recherche.</p>
        : <div className="admin-members-table-wrap"><table className="admin-members-table" aria-label="Comptes coachs">
          <thead><tr>{['#', 'Nom', 'Prénom', 'E-mail', 'Date de création', 'Statut', 'Actions'].map(label =>
            <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{listing.coaches.map((coach, index) => <tr key={coach.id}>
            <td className="admin-members-number" data-label="N°">{String(query.page * listing.pageSize + index + 1).padStart(3, '0')}</td>
            <td data-label="Nom"><span className="admin-members-name"><span className="admin-members-avatar">
              <AdminIcon path={personIcon} /></span><span>{coach.lastName || (!coach.firstName ? coach.displayName : '—')}</span></span></td>
            <td data-label="Prénom">{coach.firstName || '—'}</td>
            <td data-label="E-mail">{coach.email}</td>
            <td data-label="Date de création">{registrationDate(coach.registeredAt)}</td>
            <td data-label="Statut"><span className="admin-members-badge" data-positive={!coach.blocked}>
              {coach.blocked ? 'Bloqué' : 'Actif'}</span></td>
            <td data-label="Actions"><div className="admin-members-actions">
              <button type="button" className="admin-members-button admin-members-icon-button" aria-label="Consulter"
                title="Consulter" disabled={busy} onClick={() => select('view', coach)}><AdminIcon path={viewIcon} /></button>
              <button type="button" className="admin-members-button admin-members-icon-button" aria-label="Modifier"
                title="Modifier" disabled={busy} onClick={() => select('edit', coach)}><AdminIcon path={editIcon} /></button>
              <details className="admin-members-row-menu">
                <summary className="admin-members-button admin-members-icon-button" aria-label="Actions sur le compte"
                  title="Actions sur le compte"><AdminIcon path={moreIcon} /></summary>
                <div><button type="button" className="admin-members-button admin-members-status-action" disabled={busy}
                  onClick={event => {
                    event.currentTarget.closest('details').open = false
                    if (coach.blocked) mutate(() => setAdminCoachBlocked(coach.id, false), 'Compte débloqué.')
                    else select('block', coach)
                  }}>{coach.blocked ? 'Débloquer' : 'Bloquer'}</button></div>
              </details>
            </div></td>
          </tr>)}</tbody>
        </table></div>}
      {listing.matching > 0 && <div className="admin-members-pagination">
        <span>Affichage de {query.page * listing.pageSize + 1} à {query.page * listing.pageSize + listing.coaches.length}
          {' '}sur {listing.matching} coachs</span>
        <nav aria-label="Pagination des coachs">
          <button className="admin-members-button" type="button" aria-label="Page précédente" disabled={query.page === 0}
            onClick={() => setQuery({ ...query, page: query.page - 1 })}>‹</button>
          {pages.map((page, index) => <span key={page}>
            {index > 0 && page - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
            <button type="button" className="admin-members-button" aria-label={`Page ${page + 1}`}
              aria-current={page === query.page ? 'page' : undefined}
              onClick={() => setQuery({ ...query, page })}>{page + 1}</button>
          </span>)}
          <button className="admin-members-button" type="button" aria-label="Page suivante"
            disabled={query.page + 1 >= pageCount} onClick={() => setQuery({ ...query, page: query.page + 1 })}>›</button>
        </nav>
      </div>}
    </>}
    {dialog && <CoachDialog selection={dialog} busy={busy} error={feedback?.error} onClose={() => setDialog(null)}
      onCreate={values => mutate(() => createAdminCoach(values), 'Invitation envoyée au coach.')}
      onSave={(coach, values) => mutate(() => updateAdminCoach(coach.id, values), 'Identité du coach mise à jour.')}
      onBlock={coach => mutate(() => setAdminCoachBlocked(coach.id, true), 'Compte bloqué.')} />}
  </section>
}
