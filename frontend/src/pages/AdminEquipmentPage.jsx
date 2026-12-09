import { useEffect, useRef, useState } from 'react'
import {
  createAdminEquipment, readAdminEquipment, setAdminEquipmentStatus, updateAdminEquipment,
} from '../adminEquipmentApi.js'
import AdminIcon from '../components/AdminIcon.jsx'
import EquipmentIcon from '../components/equipment/EquipmentIcon.jsx'
import { getEquipmentCategoryLabel } from '../utils/equipmentCatalog.js'
import './AdminEquipmentPage.css'

const initialQuery = { search: '', status: 'ALL', category: '', page: 0 }
const statusLabels = {
  AVAILABLE: 'Disponible',
  MAINTENANCE: 'En maintenance',
  DISABLED: 'Désactivée',
}
const statusOptions = [
  ['AVAILABLE', 'Disponible'],
  ['MAINTENANCE', 'En maintenance'],
  ['DISABLED', 'Désactivée'],
]
const newMachineStatusOptions = statusOptions.filter(([value]) => value !== 'DISABLED')
const stats = [
  ['total', 'Total des machines', 'M4 17h15a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4Zm11 0 3-13h3M13 8h4M7 19h9'],
  ['available', 'Machines disponibles', 'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14.01l-3-3'],
  ['maintenance', 'En maintenance', 'm14.7 6.3 3-3a4 4 0 0 1-5.4 5.4L6 15l3 3 6.3-6.3a4 4 0 0 1 5.4-5.4l-3 3M5 19l-2 2'],
  ['disabled', 'Machines désactivées', 'M12 2v10m6.4-6.4a9 9 0 1 1-12.8 0'],
]
const viewIcon = 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
const editIcon = 'm4 16 11-11 4 4L8 20H4zM13 7l4 4'
const powerIcon = 'M12 2v10m6.4-6.4a9 9 0 1 1-12.8 0'
const activateIcon = 'M8 5v14l11-7z'
const defaultMachine = { name: '', type: '', category: '', status: 'AVAILABLE' }

function EquipmentDialog({ selection, error, busy, onClose, onSave, onChangeStatus }) {
  const dialog = useRef(null)
  const machine = selection.machine || defaultMachine
  const editing = selection.mode === 'edit'
  const viewing = selection.mode === 'view'
  const disabling = selection.mode === 'disable'
  const title = selection.mode === 'new' ? 'Nouvelle machine'
    : editing ? 'Modifier la machine' : viewing ? 'Consulter la machine' : 'Désactiver la machine'

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  function submit(event) {
    event.preventDefault()
    if (busy) return
    onSave(machine.id, Object.fromEntries(new FormData(event.currentTarget)))
  }

  return <dialog ref={dialog} className="admin-equipment-dialog" aria-labelledby="admin-equipment-dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <header>
      <h2 id="admin-equipment-dialog-title">{title}</h2>
      <button type="button" className="admin-members-button admin-equipment-close" aria-label="Fermer"
        disabled={busy} onClick={onClose}>×</button>
    </header>
    {error && <p className="admin-members-error" role="alert">{error}</p>}
    {viewing ? <>
      <dl className="admin-equipment-details">
        <dt>Identifiant</dt><dd>{machine.id}</dd>
        <dt>Nom</dt><dd>{machine.name}</dd>
        <dt>Catégorie</dt><dd>{getEquipmentCategoryLabel(machine.category)}</dd>
        <dt>Type</dt><dd>{machine.type}</dd>
        <dt>Statut</dt><dd><span className="admin-equipment-badge" data-status={machine.status}>{statusLabels[machine.status]}</span></dd>
      </dl>
      <button className="admin-members-button" type="button" onClick={onClose}>Fermer</button>
    </> : disabling ? <>
      <p>Cette machine ne pourra plus être sélectionnée pour de nouvelles séances. Son historique sera conservé.</p>
      <div className="admin-member-dialog-actions">
        <button className="admin-members-button" type="button" disabled={busy} onClick={onClose}>Annuler</button>
        <button className="admin-members-button admin-equipment-danger" type="button" disabled={busy}
          onClick={() => onChangeStatus(machine, 'DISABLED')}>Confirmer la désactivation</button>
      </div>
    </> : <form onSubmit={submit}>
      <div className="admin-equipment-fields">
        <label>Nom de la machine
          <input name="name" required maxLength={120} defaultValue={machine.name} />
        </label>
        <label>Type du modèle
          <input name="type" required maxLength={50} defaultValue={machine.type} placeholder="Ex. TREADMILL" />
        </label>
        <label>Catégorie
          <input name="category" required maxLength={50} defaultValue={machine.category} placeholder="Ex. cardio" />
        </label>
        {(selection.mode === 'new' || machine.status !== 'DISABLED') && <label>Statut
          <select name="status" defaultValue={machine.status} required>
            {newMachineStatusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>}
        {machine.id != null && <p className="admin-equipment-id">Identifiant PostgreSQL : {machine.id}</p>}
      </div>
      <div className="admin-member-dialog-actions">
        <button className="admin-members-button" type="button" disabled={busy} onClick={onClose}>Annuler</button>
        <button className="admin-members-button admin-members-primary" type="submit" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>}
  </dialog>
}

export default function AdminEquipmentPage() {
  const [query, setQuery] = useState(initialQuery)
  const [search, setSearch] = useState('')
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState(null)
  const [selection, setSelection] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    readAdminEquipment(query, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ query, revision, data })
    }).catch(() => {
      if (!controller.signal.aborted) setState({ query, revision, error: 'Impossible de charger les machines.' })
    })
    return () => controller.abort()
  }, [query, revision])

  const current = state?.query === query && state.revision === revision ? state : null
  const listing = current?.data
  const pageCount = listing ? Math.ceil(listing.matching / listing.pageSize) : 0
  const pages = Array.from(new Set([0, query.page - 1, query.page, query.page + 1, pageCount - 1]))
    .filter(page => page >= 0 && page < pageCount).sort((a, b) => a - b)

  function select(mode, machine = defaultMachine) {
    setFeedback(null)
    setSelection({ mode, machine })
  }

  function resetFilters() {
    setSearch('')
    setQuery({ ...initialQuery })
  }

  async function mutate(action, message) {
    setBusy(true)
    setFeedback(null)
    try {
      await action()
      setSelection(null)
      setFeedback({ message })
      setRevision(value => value + 1)
    } catch (error) {
      setFeedback({ error: error.status === 400 ? 'Vérifiez les informations saisies.' : 'La modification a échoué. Réessayez.' })
    } finally {
      setBusy(false)
    }
  }

  function saveMachine(id, values) {
    const status = values.status || selection?.machine?.status || 'AVAILABLE'
    const machine = { name: values.name.trim(), type: values.type.trim(),
      category: values.category.trim(), status }
    if (id == null) mutate(() => createAdminEquipment(machine), 'Machine créée.')
    else mutate(() => updateAdminEquipment(id, machine), 'Machine modifiée.')
  }

  function changeStatus(machine, status) {
    const message = status === 'DISABLED' ? 'Machine désactivée.' : 'Machine réactivée.'
    mutate(() => setAdminEquipmentStatus(machine.id, status), message)
  }

  return <section className="admin-members admin-equipment-page" aria-labelledby="admin-equipment-title">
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
      <label>Rechercher une machine
        <input value={search} onChange={event => setSearch(event.target.value)} maxLength={255}
          placeholder="Nom, identifiant, type ou catégorie" />
      </label>
      <button type="submit" className="admin-members-button admin-members-primary">Rechercher</button>
      <label>Catégorie<select value={query.category} onChange={event => setQuery({
        ...query, category: event.target.value, search: search.trim(), page: 0,
      })}>
        <option value="">Toutes</option>
        {(listing?.categories || []).map(category => <option key={category} value={category}>
          {getEquipmentCategoryLabel(category)}
        </option>)}
      </select></label>
      <label>Statut<select value={query.status} onChange={event => setQuery({
        ...query, status: event.target.value, search: search.trim(), page: 0,
      })}>
        <option value="ALL">Tous les statuts</option>
        {statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <button type="button" className="admin-members-button admin-members-reset" onClick={resetFilters}>
        <AdminIcon path="M20 8a8 8 0 1 0 0 8M20 3v5h-5" />Réinitialiser
      </button>
      <button type="button" className="admin-members-button admin-members-primary admin-equipment-new"
        onClick={() => select('new')}>＋ Nouvelle machine</button>
    </form>
    {feedback?.message && <p className="admin-members-success" role="status">{feedback.message}</p>}
    {feedback?.error && !selection && <p className="admin-members-error" role="alert">{feedback.error}</p>}
    {!current && <p role="status">Chargement des machines…</p>}
    {current?.error && <div role="alert"><p className="admin-members-error">{current.error}</p>
      <button type="button" className="admin-members-button" onClick={() => setRevision(value => value + 1)}>Réessayer</button></div>}
    {listing && <>
      {listing.machines.length === 0 ? <p role="status">Aucune machine ne correspond à la recherche.</p>
        : <div className="admin-members-table-wrap"><table className="admin-members-table admin-equipment-table" aria-label="Machines de la salle">
          <thead><tr>{['#', 'Nom de la machine', 'Catégorie', 'Identifiant', 'Statut', 'Actions'].map(label =>
            <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{listing.machines.map((machine, index) => <tr key={machine.id}>
            <td data-label="N°">{String(query.page * listing.pageSize + index + 1).padStart(3, '0')}</td>
            <td data-label="Nom de la machine"><span className="admin-equipment-name">
              <span className="admin-equipment-icon"><EquipmentIcon type={machine.type} /></span>{machine.name}
            </span></td>
            <td data-label="Catégorie">{getEquipmentCategoryLabel(machine.category)}</td>
            <td data-label="Identifiant">{machine.id}</td>
            <td data-label="Statut"><span className="admin-equipment-badge" data-status={machine.status}>
              {statusLabels[machine.status]}
            </span></td>
            <td data-label="Actions"><div className="admin-members-actions admin-equipment-actions">
              <button type="button" className="admin-members-button admin-members-icon-button"
                aria-label={`Consulter ${machine.name}`} title="Consulter" disabled={busy}
                onClick={() => select('view', machine)}><AdminIcon path={viewIcon} /></button>
              <button type="button" className="admin-members-button admin-members-icon-button"
                aria-label={`Modifier ${machine.name}`} title="Modifier" disabled={busy}
                onClick={() => select('edit', machine)}><AdminIcon path={editIcon} /></button>
              {machine.status === 'DISABLED'
                ? <button type="button" className="admin-members-button admin-members-icon-button admin-equipment-activate"
                  aria-label={`Réactiver ${machine.name}`} title="Réactiver" disabled={busy}
                  onClick={() => changeStatus(machine, 'AVAILABLE')}><AdminIcon path={activateIcon} /></button>
                : <button type="button" className="admin-members-button admin-members-icon-button admin-equipment-disable"
                  aria-label={`Désactiver ${machine.name}`} title="Désactiver" disabled={busy}
                  onClick={() => select('disable', machine)}><AdminIcon path={powerIcon} /></button>}
            </div></td>
          </tr>)}</tbody>
        </table></div>}
      {listing.matching > 0 && <div className="admin-members-pagination">
        <span>Affichage de {query.page * listing.pageSize + 1} à {query.page * listing.pageSize + listing.machines.length}
          {' '}sur {listing.matching} machines</span>
        <nav aria-label="Pagination des machines">
          <button className="admin-members-button" type="button" aria-label="Page précédente"
            disabled={query.page === 0} onClick={() => setQuery({ ...query, page: query.page - 1 })}>‹</button>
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
    {selection && <EquipmentDialog selection={selection} error={feedback?.error} busy={busy} onClose={() => setSelection(null)}
      onSave={saveMachine} onChangeStatus={changeStatus} />}
  </section>
}
