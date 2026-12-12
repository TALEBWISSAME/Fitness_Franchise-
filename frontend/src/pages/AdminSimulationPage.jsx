import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  advanceSimulation, configureSimulation, getSimulation, pauseSimulation, resetSimulation,
  resumeSimulation, startSimulation, stopSimulation,
} from '../adminSimulationApi.js'
import { overviewCharts, scenarioProgress, SIMULATION_STATUS_LABELS } from '../simulationPresentation.js'
import './AdminSimulationPage.css'

const MODULES = [['ALL', 'Tous les modules'], ['COACHING', 'Coaching'], ['NUTRITION', 'Nutrition'], ['BADGES', 'Badges'], ['ADMIN', 'Administration']]
const METRICS = {
  members: ['Adhérents actifs', 'adhérents'], sessions: ['Séances cumulées', 'séances'],
  performance: ['Progression des charges', 'kg'], meals: ['Repas enregistrés', 'repas'],
  calories: ['Calories / jour', 'kcal'], protein: ['Protéines / jour', 'g'],
  carbs: ['Glucides / jour', 'g'], fat: ['Lipides / jour', 'g'],
  badges: ['Badges débloqués', 'badges'], equipment: ['Utilisation des machines', 'utilisations'],
}

function errorText(error) {
  if (error?.status === 401) return 'Votre session administrateur a expiré.'
  if (error?.status === 403) return 'Accès réservé à l’administrateur.'
  return error?.message || 'Le simulateur est indisponible. Vérifiez la migration et le backend.'
}

function detailPoints(events, module, member, metric, series) {
  if (metric === 'members') return series.map(point => ({ date: point.date, value: Number(point.activeMembers) || 0 }))
  const grouped = new Map();
  [...events].reverse().filter(event => (module === 'ALL' || event.module === module) && (!member || String(event.memberId) === member)).forEach(event => {
    const point = grouped.get(event.date) || { date: event.date, sessions: 0, meals: 0, badges: 0, equipment: 0, performance: 0, calories: 0, protein: 0, carbs: 0, fat: 0 }
    const payload = event.payload || {}
    if (event.type === 'WORKOUT_COMPLETED') {
      point.sessions += 1
      point.equipment += Number(payload.equipmentUses) || 0
      point.performance = Math.max(point.performance, Number(payload.performanceKg) || 0)
    }
    if (event.type === 'MEAL_RECORDED') {
      point.meals += 1
      for (const macro of ['calories', 'protein', 'carbs', 'fat']) point[macro] += Number(payload[macro]) || 0
    }
    if (event.type === 'BADGE_UNLOCKED') point.badges += 1
    grouped.set(event.date, point)
  })
  let total = 0
  return [...grouped.values()].map(point => {
    if (['sessions', 'meals', 'badges', 'equipment'].includes(metric)) {
      total += point[metric]
      return { ...point, value: total }
    }
    return { ...point, value: point[metric] ?? point.performance }
  })
}

function compactDate(value) {
  if (!value) return '—'
  const [year, month, day] = String(value).slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

function SimulationChart({ title, unit, points, compact = false }) {
  const width = 800
  const height = compact ? 250 : 290
  const plot = { left: 62, right: 780, top: 20, bottom: height - 48 }
  const max = Math.max(1, ...points.map(point => Number(point.value) || 0))
  const ticks = Array.from({ length: 5 }, (_, index) => max * (4 - index) / 4)
  const x = index => plot.left + index * (plot.right - plot.left) / Math.max(1, points.length - 1)
  const y = value => plot.bottom - (Number(value) || 0) / max * (plot.bottom - plot.top)
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(point.value)}`).join(' ')
  const dateIndexes = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])]
  const valueFormat = value => Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 1 })

  return <div className={`simulation-chart${compact ? ' simulation-chart-compact' : ''}`}>
    {points.length ? <>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title}, en ${unit}, selon la date simulée`}>
        <title>{title} — unité : {unit}</title>
        {ticks.map((tick, index) => <g key={index}>
          <line x1={plot.left} x2={plot.right} y1={y(tick)} y2={y(tick)} className="simulation-grid" />
          <text x={plot.left - 10} y={y(tick) + 4} textAnchor="end" className="simulation-axis-value">{valueFormat(tick)}</text>
        </g>)}
        <path key={`${points.length}-${points.at(-1)?.date}-${points.at(-1)?.value}`} d={path} className="simulation-line" />
        {points.map((point, index) => <circle key={`${point.date}-${index}`} cx={x(index)} cy={y(point.value)} r={compact ? 3.2 : 4} className="simulation-point" tabIndex="0">
          <title>{compactDate(point.date)} : {valueFormat(point.value)} {unit}</title>
        </circle>)}
        {dateIndexes.map(index => <g key={index}>
          <line x1={x(index)} x2={x(index)} y1={plot.bottom} y2={plot.bottom + 5} className="simulation-axis-tick" />
          <text x={x(index)} y={height - 13} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} className="simulation-axis-date">{compactDate(points[index]?.date)}</text>
        </g>)}
      </svg>
      <div className="simulation-chart-legend"><span className="simulation-legend-swatch" />{title}<span className="simulation-legend-unit">Unité : {unit}</span><strong>{valueFormat(points.at(-1)?.value ?? 0)} {unit}</strong></div>
    </> : <p className="simulation-empty">Les données apparaîtront au fil du scénario.</p>}
  </div>
}

export default function AdminSimulationPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [duration, setDuration] = useState(30)
  const [speed, setSpeed] = useState(1)
  const [module, setModule] = useState('ALL')
  const [member, setMember] = useState('')
  const [metric, setMetric] = useState('sessions')
  const [view, setView] = useState('overview')
  const [resetOpen, setResetOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [resetError, setResetError] = useState('')
  const [restartOpen, setRestartOpen] = useState(false)
  const [restartConfirmation, setRestartConfirmation] = useState('')
  const [restartError, setRestartError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const current = await getSimulation()
      setData(current)
      setDuration(current.scenarioDays)
      setSpeed(Number(current.speed))
      setError('')
    } catch (requestError) { setError(errorText(requestError)) }
  }, [])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => {
    if (data?.status !== 'RUNNING') return undefined
    const id = setInterval(refresh, 500)
    return () => clearInterval(id)
  }, [data?.status, refresh])

  const act = async (action, onFailure) => {
    setBusy(true)
    setError('')
    try {
      const next = await action()
      if (next) setData(next)
      else await refresh()
    } catch (requestError) { setError(errorText(requestError)); onFailure?.(requestError) }
    finally { setBusy(false) }
  }

  const events = data?.events || []
  const filtered = useMemo(() => events.filter(event => (module === 'ALL' || event.module === module) && (!member || String(event.memberId) === member)), [events, module, member])
  const points = useMemo(() => detailPoints(events, module, member, metric, data?.series || []), [events, module, member, metric, data])
  const charts = useMemo(() => overviewCharts(events), [events])
  const uniqueMembers = events.filter(event => event.memberId).reduce((members, event) => {
    if (!members.some(item => item.memberId === event.memberId)) members.push(event)
    return members
  }, [])
  const stats = data?.stats || {}
  const progress = scenarioProgress(data)
  const statusLabel = SIMULATION_STATUS_LABELS[data?.status] || (data ? 'État inconnu' : 'Chargement')

  return <section className="admin-simulation" aria-labelledby="simulation-title">
    <header className="simulation-heading">
      <div><p className="admin-eyebrow">ESPACE ADMIN · SCÉNARIO DÉMO</p><h1 id="simulation-title">Simulation temporelle</h1><p>Suivez l’évolution réelle des données du scénario.</p></div>
      <div className="simulation-clock"><span>DATE SIMULÉE</span><strong>{compactDate(data?.currentDate)}</strong><small>{statusLabel}</small></div>
    </header>
    {error && <p className="simulation-error" role="alert">{error}</p>}

    <section className="simulation-progress" aria-label="Avancement du scénario">
      <div className="simulation-progress-heading"><strong>Jour {progress.day} <span>sur {progress.duration}</span></strong><span>{progress.percent} %</span></div>
      <div className="simulation-progress-track" role="progressbar" aria-label="Progression temporelle" aria-valuemin="0" aria-valuemax={progress.duration} aria-valuenow={progress.day} aria-valuetext={`Jour ${progress.day} sur ${progress.duration}`}>
        <span style={{ width: `${progress.percent}%` }} />
      </div>
      <div className="simulation-progress-dates"><span>Départ : {compactDate(data?.startDate)}</span><span>Dernier jour : {compactDate(data?.currentDate)}</span><span>Durée : {progress.duration} jours</span></div>
    </section>

    <div className="simulation-controls">
      <label>Scénario<select value={duration} disabled={busy || ['RUNNING', 'PAUSED'].includes(data?.status)} onChange={event => { const value = Number(event.target.value); setDuration(value); act(() => configureSimulation({ scenarioDays: value, speed })) }}><option value="30">30 jours</option><option value="60">60 jours</option><option value="90">90 jours</option></select></label>
      <label>Vitesse<select value={speed} disabled={busy || data?.status === 'RUNNING'} onChange={event => { const value = Number(event.target.value); setSpeed(value); act(() => configureSimulation({ scenarioDays: duration, speed: value })) }}><option value="0.25">¼ jour / seconde</option><option value="1">1 jour / seconde</option><option value="5">5 jours / seconde</option><option value="20">20 jours / seconde</option></select></label>
      <div className="simulation-buttons">
        {['IDLE', 'STOPPED', 'COMPLETE'].includes(data?.status) && <button disabled={busy} onClick={() => data?.status === 'COMPLETE' ? (setRestartConfirmation(''), setRestartError(''), setRestartOpen(true)) : act(startSimulation)}>Démarrer</button>}
        {data?.status === 'RUNNING' && <button disabled={busy} onClick={() => act(pauseSimulation)}>Pause</button>}
        {data?.status === 'PAUSED' && <button disabled={busy} onClick={() => act(resumeSimulation)}>Reprendre</button>}
        {['RUNNING', 'PAUSED'].includes(data?.status) && <button className="secondary" disabled={busy} onClick={() => act(stopSimulation)}>Arrêter</button>}
        <span className="simulation-advance">Avancer : {[1, 7, 30].map(day => <button key={day} className="secondary" disabled={busy || data?.status === 'RUNNING' || data?.status === 'COMPLETE'} onClick={() => act(() => advanceSimulation(day))}>+{day} j</button>)}</span>
        <button className="secondary" disabled={busy || data?.status === 'RUNNING'} onClick={() => { setConfirmation(''); setResetError(''); setResetOpen(true) }}>Réinitialiser</button>
      </div>
    </div>

    {data?.status === 'COMPLETE' && <section className="simulation-completion" aria-labelledby="simulation-completion-title">
      <div><p className="admin-eyebrow">SCÉNARIO TERMINÉ</p><h2 id="simulation-completion-title">Bilan de la simulation</h2><p>{compactDate(data.startDate)} — {compactDate(data.currentDate)} · {progress.duration} jours</p></div>
      <dl>{[['Séances', stats.sessions], ['Repas', stats.meals], ['Badges', stats.badges], ['Utilisations machines', stats.equipmentUses]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{Number(value) || 0}</dd></div>)}</dl>
    </section>}

    <div className="simulation-cards" aria-label="Statistiques simulées">{[['Adhérents fictifs', stats.activeMembers], ['Séances cumulées', stats.sessions], ['Repas enregistrés', stats.meals], ['Badges débloqués', stats.badges], ['Utilisations machines', stats.equipmentUses]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value ?? '—'}</strong></article>)}</div>

    <div className="simulation-view-switch" role="group" aria-label="Vue des graphiques">
      <button type="button" aria-pressed={view === 'overview'} onClick={() => setView('overview')}>Vue globale</button>
      <button type="button" aria-pressed={view === 'detail'} onClick={() => setView('detail')}>Vue détaillée</button>
    </div>
    {view === 'overview' ? <section className="simulation-panel" aria-labelledby="simulation-overview-title">
      <div className="simulation-panel-head"><div><p className="admin-eyebrow">ÉVOLUTION RÉELLE DES DONNÉES</p><h2 id="simulation-overview-title">Vue globale</h2></div><span>Valeurs issues des événements enregistrés par le backend</span></div>
      <div className="simulation-overview-grid">{charts.map(chart => <article className="simulation-overview-card" key={chart.key}><h3>{chart.label}</h3><SimulationChart title={chart.label} unit={chart.unit} points={chart.points} compact /></article>)}</div>
    </section> : <section className="simulation-panel" aria-labelledby="simulation-detail-title">
      <div className="simulation-panel-head"><div><p className="admin-eyebrow">ANALYSE DÉTAILLÉE</p><h2 id="simulation-detail-title">{METRICS[metric][0]}</h2></div>
        <div className="simulation-filters">
          <label>Module<select value={module} disabled={metric === 'members'} onChange={event => setModule(event.target.value)}>{MODULES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Adhérent<select value={member} disabled={metric === 'members'} onChange={event => setMember(event.target.value)}><option value="">Tous</option>{uniqueMembers.map(event => <option key={event.memberId} value={event.memberId}>{String(event.title).split('—').at(-1).trim()}</option>)}</select></label>
          <label>Indicateur<select value={metric} onChange={event => setMetric(event.target.value)}>{Object.entries(METRICS).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
      </div>
      <SimulationChart title={METRICS[metric][0]} unit={METRICS[metric][1]} points={points} />
    </section>}

    <section className="simulation-panel"><div className="simulation-panel-head"><div><p className="admin-eyebrow">JOURNAL CHRONOLOGIQUE</p><h2>Événements simulés</h2></div><span>{filtered.length} événement(s)</span></div>
      {filtered.length ? <ol className="simulation-events">{filtered.map(event => <li key={event.id}><time>{compactDate(event.date)}</time><span className={`event-dot ${event.module.toLowerCase()}`} /><div><strong>{event.title}</strong><small>{event.module} · {event.type}</small></div></li>)}</ol> : <p className="simulation-empty">Le journal apparaîtra dès le premier événement.</p>}
    </section>

    {resetOpen && <div className="simulation-modal-backdrop"><section className="simulation-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Réinitialiser le scénario ?</h2><p>Seules les lignes enregistrées dans le registre du simulateur seront supprimées. Les comptes et données de démonstration initiales restent intacts.</p>{resetError && <p className="simulation-error" role="alert">{resetError}</p>}<label>Saisissez <strong>REINITIALISER</strong><input autoFocus value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label><div><button className="secondary" onClick={() => setResetOpen(false)}>Annuler</button><button disabled={busy || confirmation !== 'REINITIALISER'} onClick={() => act(async () => { const result = await resetSimulation(confirmation); setResetOpen(false); return result }, requestError => setResetError(errorText(requestError)))}>Confirmer la réinitialisation</button></div></section></div>}
    {restartOpen && <div className="simulation-modal-backdrop"><section className="simulation-modal" role="dialog" aria-modal="true" aria-labelledby="restart-title"><h2 id="restart-title">Relancer le scénario terminé ?</h2><p>Les données générées lors du scénario terminé seront supprimées à partir du registre du simulateur, puis une nouvelle simulation démarrera avec la durée et la vitesse sélectionnées. Les comptes et données initiales d’Adam et Sarah seront conservés.</p>{restartError && <p className="simulation-error" role="alert">{restartError}</p>}<label>Saisissez <strong>RELANCER</strong><input autoFocus value={restartConfirmation} onChange={event => setRestartConfirmation(event.target.value)} /></label><div><button className="secondary" onClick={() => setRestartOpen(false)}>Annuler</button><button disabled={busy || restartConfirmation !== 'RELANCER'} onClick={() => act(async () => { const result = await startSimulation(true); setRestartOpen(false); setRestartConfirmation(''); return result }, requestError => setRestartError(errorText(requestError)))}>Réinitialiser et démarrer</button></div></section></div>}
  </section>
}
