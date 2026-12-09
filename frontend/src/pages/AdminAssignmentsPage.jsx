import { useEffect, useRef, useState } from 'react'
import {
  assignAdminCoach, readAdminAssignments, removeAdminCoach,
} from '../adminAssignmentsApi.js'
import AdminIcon from '../components/AdminIcon.jsx'
import './AdminMembersPage.css'
import './AdminAssignmentsPage.css'

const stats = [
  ['members', 'Total des adhérents', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m5-4a4 4 0 0 1 0 8m5 10v-2a4 4 0 0 0-4-4'],
  ['assigned', 'Adhérents avec coach', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3 3 6-6'],
  ['unassigned', 'Adhérents sans coach', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m12 4-6 6m0-6 6 6'],
  ['coaches', 'Coachs actifs', 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
]
const personIcon = 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
const initialQuery = { search: '', status: 'ALL', page: 0 }

function fullName(person) {
  return [person.firstName, person.lastName].filter(Boolean).join(' ') || person.displayName || 'Adhérent'
}

function AssignmentDialog({ selection, coaches, busy, error, onClose, onAssign, onReviewReplace, onReplace, onRemove }) {
  const dialog = useRef(null)
  const [coachId, setCoachId] = useState('')
  const { mode, member } = selection
  const replacing = mode === 'replace'
  const confirmingReplace = mode === 'confirm-replace'
  const removing = mode === 'confirm-remove'
  const availableCoaches = coaches.filter(coach => !replacing || coach.id !== member.coachId)
  const selectedCoach = selection.coach ?? availableCoaches.find(coach => coach.id === Number(coachId))

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  function submit(event) {
    event.preventDefault()
    if (busy) return
    if (removing) onRemove(member)
    else if (confirmingReplace) onReplace(member, selection.coach)
    else if (replacing) onReviewReplace(member, availableCoaches.find(coach => coach.id === Number(coachId)))
    else onAssign(member, Number(coachId))
  }

  const title = removing ? 'Retirer le coach'
    : confirmingReplace ? 'Confirmer le remplacement'
      : replacing ? 'Remplacer le coach' : 'Attribuer un coach'

  return <dialog ref={dialog} className="admin-member-dialog admin-assignment-dialog"
    aria-labelledby="admin-assignment-dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <h2 id="admin-assignment-dialog-title">{title}</h2>
    <p><strong>Adhérent :</strong> {fullName(member)} · {member.email}</p>
    {removing ? <p>Le coach actuel {member.coachName} perdra immédiatement l’accès à cet adhérent.</p>
      : confirmingReplace ? <p>Remplacer {member.coachName} par {selection.coach?.displayName} ? Les droits du coach actuel seront révoqués immédiatement.</p>
        : <form onSubmit={submit}>
          {replacing && <p>Coach actuel : <strong>{member.coachName}</strong>. Son accès sera révoqué dès le remplacement.</p>}
          {availableCoaches.length ? <label className="admin-assignment-select">Sélectionner un coach actif
            <select value={coachId} onChange={event => setCoachId(event.target.value)} required>
              <option value="" disabled>Choisir un coach</option>
              {availableCoaches.map(coach => <option key={coach.id} value={coach.id}>
                {coach.displayName} · {coach.email}
              </option>)}
            </select>
          </label> : <p role="status">Aucun autre coach actif n’est disponible.</p>}
          {error && <p className="admin-members-error" role="alert">{error}</p>}
          <div className="admin-member-dialog-actions">
            <button className="admin-members-button" type="button" onClick={onClose} disabled={busy}>Annuler</button>
            <button className="admin-members-button admin-members-primary" type="submit"
              disabled={busy || !availableCoaches.length || !selectedCoach}>
              {replacing ? 'Continuer' : 'Attribuer'}
            </button>
          </div>
        </form>}
    {(removing || confirmingReplace) && <>
      {error && <p className="admin-members-error" role="alert">{error}</p>}
      <form onSubmit={submit}>
        <div className="admin-member-dialog-actions">
          <button className="admin-members-button" type="button" onClick={onClose} disabled={busy}>Annuler</button>
          <button className="admin-members-button admin-members-primary" type="submit" disabled={busy}>
            {removing ? 'Confirmer le retrait' : 'Confirmer le remplacement'}
          </button>
        </div>
      </form>
    </>}
  </dialog>
}

export default function AdminAssignmentsPage() {
  const [query, setQuery] = useState(initialQuery)
  const [search, setSearch] = useState('')
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    readAdminAssignments(query, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ query, revision, data })
    }).catch(() => {
      if (!controller.signal.aborted) setState({ query, revision, error: 'Impossible de charger les attributions.' })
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

  function select(mode, member) {
    setFeedback(null)
    setDialog({ mode, member })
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
      const message = error.status === 409 ? 'Le compte sélectionné est bloqué, en attente d’activation ou n’a plus le rôle attendu.'
        : error.status === 404 ? 'Cette attribution ou ce compte n’existe plus.'
          : error.status === 400 ? 'Vérifiez les comptes sélectionnés.'
            : 'La modification a échoué. Réessayez.'
      setFeedback({ error: message })
    } finally { setBusy(false) }
  }

  function reviewReplace(member, coach) {
    if (coach) setDialog({ mode: 'confirm-replace', member, coach })
  }

  const statsByKey = listing?.stats
  return <section className="admin-members admin-assignments" aria-labelledby="admin-assignments-title">
    <dl className="admin-members-stats" aria-label="Statistiques d’attribution">
      {stats.map(([key, label, icon]) => <div key={key} data-stat={key}>
        <span className="admin-members-stat-icon"><AdminIcon path={icon} /></span>
        <dt>{label}</dt><dd>{statsByKey
          ? (key === 'members' ? statsByKey.totalMembers
            : key === 'assigned' ? statsByKey.assignedMembers
              : key === 'unassigned' ? statsByKey.unassignedMembers : statsByKey.activeCoaches).toLocaleString('fr-FR')
          : '—'}</dd>
      </div>)}
    </dl>
    <form className="admin-members-filters" onSubmit={event => {
      event.preventDefault()
      setQuery(previous => ({ ...previous, search: search.trim(), page: 0 }))
    }}>
      <label>Rechercher un adhérent<input value={search} onChange={event => setSearch(event.target.value)}
        maxLength={255} placeholder="Nom, prénom, e-mail ou coach" /></label>
      <button type="submit" className="admin-members-button admin-members-primary">Rechercher</button>
      <label>Attribution<select value={query.status} onChange={event => setQuery({
        ...query, status: event.target.value, search: search.trim(), page: 0,
      })}>
        <option value="ALL">Toutes</option><option value="ASSIGNED">Avec coach</option>
        <option value="UNASSIGNED">Sans coach</option>
      </select></label>
      <button type="button" className="admin-members-button admin-members-reset" onClick={resetFilters}>
        <AdminIcon path="M20 8a8 8 0 1 0 0 8M20 3v5h-5" />Réinitialiser
      </button>
    </form>
    {feedback?.message && <p className="admin-members-success" role="status">{feedback.message}</p>}
    {feedback?.error && !dialog && <p className="admin-members-error" role="alert">{feedback.error}</p>}
    {!current && <p role="status">Chargement des attributions…</p>}
    {current?.error && <div role="alert"><p className="admin-members-error">{current.error}</p>
      <button type="button" className="admin-members-button" onClick={() => setRevision(value => value + 1)}>Réessayer</button></div>}
    {listing && <>
      {listing.members.length === 0 ? <p role="status">Aucun adhérent ne correspond à ces filtres.</p>
        : <div className="admin-members-table-wrap"><table className="admin-members-table" aria-label="Attributions des coachs">
          <thead><tr>{['#', 'Nom', 'Prénom', 'E-mail', 'Coach attribué', 'Statut', 'Actions'].map(label =>
            <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{listing.members.map((member, index) => {
            const assigned = member.coachId != null
            return <tr key={member.id}>
              <td className="admin-members-number" data-label="N°">{String(query.page * listing.pageSize + index + 1).padStart(3, '0')}</td>
              <td data-label="Nom"><span className="admin-members-name"><span className="admin-members-avatar">
                <AdminIcon path={personIcon} /></span><span>{member.lastName || member.displayName}</span></span></td>
              <td data-label="Prénom">{member.firstName || '—'}</td>
              <td data-label="E-mail">{member.email}</td>
              <td data-label="Coach attribué">{assigned
                ? <>{member.coachName}<small>{member.coachEmail}</small>
                  {member.coachBlocked && <small className="admin-assignment-warning">Compte coach bloqué — accès suspendu</small>}</>
                : '—'}</td>
              <td data-label="Statut"><span className="admin-members-badge" data-positive={assigned}>
                {assigned ? 'Attribué' : 'Non attribué'}
              </span>{member.blocked && <small className="admin-assignment-warning">Adhérent bloqué — accès suspendu</small>}</td>
              <td data-label="Actions"><div className="admin-members-actions admin-assignment-actions">
                {assigned
                  ? <button className="admin-members-button" type="button" disabled={busy || member.blocked}
                    onClick={() => select('replace', member)}>Remplacer</button>
                  : <button className="admin-members-button admin-members-primary" type="button"
                    disabled={busy || member.blocked} onClick={() => select('assign', member)}>Attribuer</button>}
                {assigned && <button className="admin-members-button admin-members-status-action" type="button"
                  disabled={busy} onClick={() => select('confirm-remove', member)}>Retirer</button>}
              </div></td>
            </tr>
          })}</tbody>
        </table></div>}
      {listing.matching > 0 && <div className="admin-members-pagination">
        <span>Affichage de {query.page * listing.pageSize + 1} à {query.page * listing.pageSize + listing.members.length}
          {' '}sur {listing.matching} adhérents</span>
        <nav aria-label="Pagination des attributions">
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
    {dialog && <AssignmentDialog key={`${dialog.mode}-${dialog.member.id}`} selection={dialog}
      coaches={listing?.coaches ?? []} busy={busy} error={feedback?.error} onClose={() => setDialog(null)}
      onAssign={(member, coachId) => mutate(() => assignAdminCoach(member.id, coachId), 'Coach attribué.')}
      onReviewReplace={reviewReplace}
      onReplace={(member, coach) => mutate(() => assignAdminCoach(member.id, coach.id),
        'Coach remplacé. Les droits précédents sont révoqués.')}
      onRemove={member => mutate(() => removeAdminCoach(member.id), 'Coach retiré. Ses droits d’accès sont révoqués.')} />}
  </section>
}
