import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { getApi, writeApi } from '../api.js'
import './HealthRecord.css'
import './HealthPremium.css'
import './HealthCompact.css'
import { readHealthDescription } from '../utils/healthDescription.js'

const HealthItemForm = lazy(() => import('./HealthItemForm.jsx'))
const HealthOverview = lazy(() => import('./HealthOverview.jsx'))
const HealthSharingPanel = lazy(() => import('./HealthSharingPanel.jsx'))

const categories = [
  { key: 'INJURY', title: 'Blessures', add: 'Ajouter une blessure', empty: 'Aucune blessure renseignée.' },
  { key: 'ALLERGY', title: 'Allergies', add: 'Ajouter une allergie', empty: 'Aucune allergie renseignée.' },
  { key: 'LIMITATION', title: 'Limitations physiques', add: 'Ajouter une limitation', empty: 'Aucune limitation physique renseignée.' },
]
const measurements = [['heightCm', 'Taille', 'cm', 300], ['weightKg', 'Poids', 'kg', 700]]
const formatNumber = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const iconPaths = {
  EDIT: 'm15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14v6Z',
  DELETE: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  heightCm: 'M8 3h8v18H8zM8 7h4m-4 5h4m-4 5h4',
  weightKg: 'M5 7h14l2 14H3L5 7Zm3 0V5a4 4 0 0 1 8 0v2m-4 4v3',
  INJURY: 'M4 12h4l2-6 4 12 2-6h4',
  ALLERGY: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v2m0 16v2m10-10h-2M4 12H2m17.07-7.07-1.42 1.42M6.35 17.65l-1.42 1.42m14.14 0-1.42-1.42M6.35 6.35 4.93 4.93',
  LIMITATION: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5m4-9v5h-5',
  IMC: 'M12 3v18M5 6h14M5 6l-4 8h8L5 6m14 0-4 8h8l-4-8M8 21h8',
  PRIVATE: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
}

function HealthIcon({ name }) {
  return <svg className="health-label-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={iconPaths[name]} />
  </svg>
}

function HealthEntryContent({ item }) {
  const fields = readHealthDescription(item.category, item.description)
  return <div className="health-item-description">
    <strong className="health-entry-name">{fields.free ? item.description : fields.name}</strong>
    {!fields.free && <>
      {(fields.zone || fields.detail) && <p className="health-entry-detail">{fields.zone || fields.detail}</p>}
      {fields.date && <p className="health-entry-detail">Date : <time dateTime={fields.date}>{fields.date.split('-').reverse().join('/')}</time></p>}
      {fields.note && <p className="health-entry-detail">{fields.note}</p>}
      {fields.allergyCategory && <span className="health-entry-category">{fields.allergyCategory}</span>}
      {fields.status && <span className="health-entry-status">{fields.status}</span>}
    </>}
  </div>
}

function Feedback({ feedback, scope, id }) {
  if (feedback?.scope !== scope) return null
  return <p id={id} className={`profile-message health-feedback profile-message-${feedback.error ? 'error' : 'success'}`}
    role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>
}

function HealthCategory({ category, items, busy, feedback, mutate, setRecord, clearFeedback, sharing }) {
  const [editor, setEditor] = useState(null)
  const [focusRequest, setFocusRequest] = useState(null)
  const handledFocusRequest = useRef(null)
  const addButton = useRef(null)
  const editButtons = useRef({})
  const id = useId()
  useEffect(() => {
    if (busy || editor !== null || !focusRequest || handledFocusRequest.current === focusRequest) return
    const button = focusRequest.target === 'add' ? addButton.current : editButtons.current[focusRequest.target]
    button?.focus()
    handledFocusRequest.current = focusRequest
  }, [busy, editor, focusRequest])
  function closeEditor(itemId) {
    setEditor(null)
    setFocusRequest({ target: itemId ?? 'add' })
  }
  async function save(body, item) {
    const saved = await mutate(item ? `${category.key}:${item.id}` : category.key, async () => {
      const data = await writeApi(`/me/health/items${item ? `/${item.id}` : ''}`, body, item ? 'PUT' : 'POST')
      setRecord(previous => ({ ...previous, items: item
        ? previous.items.map(entry => entry.id === data.id ? data : entry) : [...previous.items, data] }))
    }, item ? 'Élément modifié.' : 'Élément ajouté.')
    if (saved) closeEditor(item?.id)
  }
  return <section className="health-category" data-health-category={category.key} aria-labelledby={id}>
    <header className="health-section-heading">
      <h3 id={id}><span className="health-label"><HealthIcon name={category.key} />{category.title}</span> <span className="health-count" aria-label={`${items.length} élément${items.length !== 1 ? 's' : ''}`}>{items.length}</span></h3>
    </header>
    <button ref={addButton} type="button" className="profile-cancel-button health-add-button" disabled={busy}
      aria-expanded={editor === 'add'} aria-controls={`${id}-add`} onClick={() => { clearFeedback(); setEditor('add') }}><span aria-hidden="true">＋</span>{category.add}</button>
    {!items.length && <p className="health-empty">{category.empty}</p>}
    {!!items.length && <ul className="health-items">{items.map(item => <li key={item.id}>
      <div className="health-entry-main"><HealthEntryContent item={item} /><span className={`health-share-badge${sharing?.items.includes(item.id) ? ' is-shared' : ''}`}>{sharing ? sharing.items.includes(item.id) ? 'Partagé' : 'Privé' : 'État non vérifié'}</span></div>
          <div className="health-entry-actions">
            <button ref={node => { editButtons.current[item.id] = node }} type="button" className="profile-cancel-button" disabled={busy}
              aria-label={`Modifier : ${item.description}`} onClick={() => { clearFeedback(); setEditor(item.id) }} title="Modifier"><HealthIcon name="EDIT" /></button>
            <button type="button" className="profile-cancel-button health-delete-button" disabled={busy}
              aria-label={`Supprimer : ${item.description}`} onClick={async () => {
                if (!window.confirm('Supprimer cet élément du dossier ?')) return
                const deleted = await mutate(`${category.key}:${item.id}`, async () => {
                  await writeApi(`/me/health/items/${item.id}`, undefined, 'DELETE')
                  setRecord(previous => ({ ...previous, items: previous.items.filter(entry => entry.id !== item.id) }))
                }, 'Élément supprimé.', category.key)
                if (deleted) setFocusRequest({ target: 'add' })
              }} title="Supprimer"><HealthIcon name="DELETE" /></button>
          </div>{editor !== item.id && <Feedback feedback={feedback} scope={`${category.key}:${item.id}`} />}
    </li>)}</ul>}
    <div id={`${id}-add`}>
      {editor !== null && <HealthItemForm key={editor} item={editor === 'add' ? undefined : items.find(item => item.id === editor)}
        category={category} busy={busy} feedback={feedback}
        onSave={body => save(body, editor === 'add' ? undefined : items.find(item => item.id === editor))}
        onCancel={() => { clearFeedback(); closeEditor(editor === 'add' ? undefined : editor) }} />}
    </div>
    {editor === null && <Feedback feedback={feedback} scope={category.key} />}
  </section>
}

export default function HealthRecord() {
  const [view, setView] = useState('home')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [sharing, setSharing] = useState(null)
  const [sharingError, setSharingError] = useState('')
  const [sharingVersion, setSharingVersion] = useState(0)
  const [record, setRecord] = useState(null)
  const [values, setValues] = useState({ heightCm: '', weightKg: '' })
  const [editingMeasures, setEditingMeasures] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const pending = useRef(false)
  const measureButton = useRef(null)
  const measureInput = useRef(null)
  const restoreMeasureFocus = useRef(false)
  const id = useId()
  useEffect(() => {
    const controller = new AbortController()
    getApi('/me/health', controller.signal).then(data => {
      setRecord(data)
      setValues({ heightCm: data.heightCm ?? '', weightKg: data.weightKg ?? '' })
      setError('')
    }).catch(err => { if (err.name !== 'AbortError') setError(err.message) })
    return () => controller.abort()
  }, [reload])
  useEffect(() => {
    const controller = new AbortController()
    getApi('/me/health/sharing', controller.signal).then(data => { if (!controller.signal.aborted) { setSharing(data); setSharingError('') } })
      .catch(err => { if (!controller.signal.aborted) setSharingError(err.message) })
    return () => controller.abort()
  }, [sharingVersion])
  useEffect(() => {
    if (editingMeasures) measureInput.current?.focus()
    else if (!busy && restoreMeasureFocus.current) {
      measureButton.current?.focus()
      restoreMeasureFocus.current = false
    }
  }, [editingMeasures, busy])

  async function mutate(scope, action, success, successScope = scope) {
    if (pending.current) return false
    pending.current = true
    setBusy(true); setFeedback(null)
    try { await action(); setSharing(null); setSharingVersion(value => value + 1); setFeedback({ scope: successScope, text: success }); return true }
    catch (err) { setFeedback({ scope, text: err.message, error: true }); return false }
    finally { pending.current = false; setBusy(false) }
  }
  function closeMeasures() {
    restoreMeasureFocus.current = true
    setEditingMeasures(false)
  }
  return <section className="profile-form health-record health-premium" data-health-view={view} aria-labelledby={`${id}-title`} aria-busy={busy}>
    <header className="health-editorial-banner"><img src="/images/home-premium/hero.png" alt="" decoding="async" /><div><p className="health-eyebrow">FITNESS FRANCHISE · SANTÉ</p><h2>{view === 'home' ? <>Mon espace <em>Santé</em></> : view === 'sharing' ? <>Confidentialité et <em>partage</em></> : <>Mon dossier <em>médical</em></>}</h2><p>Vos informations personnelles, vos choix. Gérez votre dossier en toute confidentialité.</p></div></header>
    <header className="health-heading profile-form-heading">
      <span className="profile-icon-bubble profile-settings-icon"><HealthIcon name="INJURY" /></span>
      <div>
      <div className="health-title-row"><h3 id={`${id}-title`}>Mon dossier santé</h3><span className="health-private"><HealthIcon name="PRIVATE" />{sharing ? sharing.measurements.length + sharing.items.length + sharing.nutrition.length ? 'Partage sélectif' : 'Privé' : 'Vérification…'}</span></div>
      </div>
    </header>
    <div className="health-tabs" role="group" aria-label="Vues de l’espace santé">
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'home'} onClick={() => setView('home')}>Mon espace Santé</button>
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'record'} onClick={() => setView('record')}>Mon dossier</button>
      <button type="button" className="profile-cancel-button" aria-pressed={view === 'sharing'} onClick={() => setView('sharing')}>Partage avec mon coach</button>
    </div>
    <Suspense fallback={<p role="status">Chargement de l’espace santé…</p>}>
    {view === 'sharing' ? <HealthSharingPanel record={record} state={sharing} error={sharingError} onChange={setSharing} onRetry={() => { setSharing(null); setSharingError(''); setSharingVersion(value => value + 1) }} />
      : view === 'home' ? <>{record ? <HealthOverview record={record} sharing={sharing} onRecord={key => { setCategoryFilter(key); setView('record') }} onSharing={() => setView('sharing')} onMeasures={() => { setView('record'); setEditingMeasures(true) }} /> : error ? <p className="profile-message profile-message-error" role="alert">{error}<button className="profile-cancel-button" type="button" onClick={() => { setError(''); setReload(value => value + 1) }}>Réessayer</button></p> : <p role="status">Chargement du dossier…</p>}</>
      : <>
        <nav className="health-category-tabs" aria-label="Rubriques du dossier médical">{[{ key: 'ALL', title: 'Tout le dossier' }, ...categories].map(category => <button className="profile-cancel-button" type="button" key={category.key} aria-pressed={categoryFilter === category.key} onClick={() => setCategoryFilter(category.key)}>{category.title}{record && category.key !== 'ALL' && ` (${record.items.filter(item => item.category === category.key).length})`}</button>)}</nav>
        {!record && !error && <p role="status">Chargement du dossier…</p>}
        {!record && error && <div><p className="profile-message profile-message-error" role="alert">{error}</p>
          <button type="button" className="profile-cancel-button" onClick={() => { setError(''); setReload(n => n + 1) }}>Réessayer</button></div>}
        {record && <div className="health-dashboard-cards">
          <section className="health-measures" aria-labelledby={`${id}-measures`}>
            <header className="health-section-heading"><h3 id={`${id}-measures`}>Mes mesures</h3>
              {!editingMeasures && <button ref={measureButton} type="button" className="profile-cancel-button" disabled={busy}
                aria-expanded={false} aria-controls={`${id}-measure-form`} onClick={() => {
                  setValues({ heightCm: record.heightCm ?? '', weightKg: record.weightKg ?? '' })
                  setFeedback(null); setEditingMeasures(true)
                }}>Modifier les mesures</button>}
            </header>
            <dl className="health-measure-cards">{measurements.map(([key, label, unit]) => <div className="health-measure-card" data-measure={key} key={key}>
              <dt className="health-label"><HealthIcon name={key} />{label}</dt>
              <dd>{record[key] == null ? <span className="health-unset">Non renseigné{key === 'heightCm' ? 'e' : ''}</span>
                : <>{formatNumber.format(record[key])} <span className="health-unit">{unit}</span></>}<small className="health-measure-sharing">{sharing ? sharing.measurements.includes(key) ? 'Partagé' : 'Privé' : 'État non vérifié'}</small></dd>
            </div>)}
              <div className="health-measure-card">
                <dt className="health-label"><HealthIcon name="IMC" />IMC</dt>
                <dd>{record.heightCm > 0 && record.weightKg > 0
                  ? formatNumber.format(record.weightKg / (record.heightCm / 100) ** 2)
                  : <span className="health-unset">Non calculé</span>}</dd>
              </div>
            </dl>
            <div id={`${id}-measure-form`}>{editingMeasures && <form className="health-measure-form" onSubmit={async event => {
              event.preventDefault()
              const saved = await mutate('measures', async () => {
                const data = await writeApi('/me/health', Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === '' ? null : Number(value)])), 'PUT')
                setRecord(data)
              }, 'Mesures enregistrées.')
              if (saved) closeMeasures()
            }}>
              <div className="profile-fields">{measurements.map(([key, label, unit, max], index) =>
                <label className="profile-field" key={key} htmlFor={`${id}-${key}`}>{label} ({unit})
                  <span className="profile-input-wrap"><input id={`${id}-${key}`} ref={index === 0 ? measureInput : undefined}
                    type="number" min="0.01" max={max} step="0.01" value={values[key]} disabled={busy}
                    aria-describedby={`${id}-measure-help`}
                    onChange={event => setValues(previous => ({ ...previous, [key]: event.target.value }))} /></span>
                </label>)}</div>
              <p className="health-hint" id={`${id}-measure-help`}>Laissez un champ vide pour effacer cette mesure.</p>
              <div className="health-actions"><button className="profile-save-button" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les mesures'}</button>
                <button className="profile-cancel-button" type="button" disabled={busy} onClick={() => { setFeedback(null); closeMeasures() }}>Annuler</button></div>
            </form>}</div>
            <Feedback feedback={feedback} scope="measures" />
          </section>
          <div className="health-category-grid">{categories.filter(category => categoryFilter === 'ALL' || category.key === categoryFilter).map(category => <HealthCategory key={category.key} category={category}
            items={record.items.filter(item => item.category === category.key)} busy={busy} sharing={sharing}
            feedback={feedback} mutate={mutate} setRecord={setRecord} clearFeedback={() => setFeedback(null)} />)}</div>
        </div>}
      </>}
    </Suspense>
  </section>
}
