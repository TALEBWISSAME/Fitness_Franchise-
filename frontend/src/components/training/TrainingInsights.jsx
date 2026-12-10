import { useId, useState } from 'react'
import { dateLabel, exerciseNames, monthCells, performancePoints, shiftMonth, todayParis } from '../../utils/trainingProgress.js'
import TrainingIcon from './TrainingIcon.jsx'

export function TrainingCalendar({ programs, onSelectProgram, sessions = null, compact = false, showMembers = false }) {
  const [month, setMonth] = useState(todayParis().slice(0, 7))
  const [selected, setSelected] = useState('')
  const today = todayParis()
  const events = programs.filter(p => selected ? p.scheduledDate === selected : p.scheduledDate.startsWith(month))
    .toSorted((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.id - b.id)
  const title = new Date(`${month}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  return <section className={`coaching-card coaching-calendar-card${compact ? ' sport-compact-calendar' : ''}`}><h2>Calendrier des entraînements</h2><p className="coaching-muted">Les dates correspondent aux programmes du coach. {sessions ? 'Le vert indique les séances confirmées par le serveur.' : 'Le vert indique les exercices terminés, pas une confirmation de séance.'}</p><div className="sport-calendar-legend"><span>● Prévu / à poursuivre</span><span>● {sessions ? 'Séances confirmées' : 'Exercices terminés'}</span></div>
    <div className="coaching-calendar-layout"><div>
      <div className="coaching-month-nav"><button type="button" className="coaching-icon-button" aria-label="Mois précédent" onClick={() => { setMonth(shiftMonth(month, -1)); setSelected('') }}><TrainingIcon name="left" /></button>
        <label><span className="coaching-sr-only">Mois affiché</span><input aria-label="Mois affiché" type="month" required value={month} onChange={e => { if (e.target.value) { setMonth(e.target.value); setSelected('') } }} /></label>
        <button type="button" className="coaching-icon-button" aria-label="Mois suivant" onClick={() => { setMonth(shiftMonth(month, 1)); setSelected('') }}><TrainingIcon name="right" /></button></div>
      <span className="coaching-sr-only" aria-live="polite">{title}</span>
      <div className="coaching-calendar">{['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => <strong key={d}>{d}</strong>)}
        {monthCells(month).map((day, i) => day ? <button key={day} type="button" className="coaching-day" data-event={programs.some(p => p.scheduledDate === day)} data-done={programs.some(p => p.scheduledDate === day) && programs.filter(p => p.scheduledDate === day).every(p => (sessions ? sessions.some(s => s.status === 'COMPLETED' && s.programIds.includes(p.id)) : p.exercises.length > 0 && p.exercises.every(e => e.result?.completed)))} aria-pressed={selected === day} aria-current={day === today ? 'date' : undefined}
          aria-label={`${dateLabel(day)}, ${programs.filter(p => p.scheduledDate === day).length} entraînement(s)`} onClick={() => setSelected(selected === day ? '' : day)}><time dateTime={day}>{Number(day.slice(-2))}</time></button> : <span key={`empty-${i}`} />)}
      </div><button className="coaching-text-button" type="button" onClick={() => { setMonth(today.slice(0, 7)); setSelected('') }}>Aujourd’hui</button>
    </div>{(!compact || selected) && <div className="coaching-agenda"><h3>{selected ? dateLabel(selected) : 'Entraînements du mois'}</h3>
      {!events.length && <p className="coaching-muted">Aucun entraînement prévu.</p>}
      {events.map(p => <button key={p.id} type="button" className="coaching-agenda-event" onClick={() => onSelectProgram(p.id)}><img className="sport-agenda-image" src="/images/coaching/calendrier.webp" alt="" /><span><strong>{p.title}</strong><span>{dateLabel(p.scheduledDate)}{showMembers && ` · ${p.memberName}`}</span><span>{p.exercises.length > 0 && p.exercises.every(e => e.result?.completed) ? 'Exercices terminés' : 'Prévu · exercices à terminer'}</span></span></button>)}
    </div>}</div>
  </section>
}

export function TrainingPerformance({ programs, compact = false }) {
  const [name, setName] = useState('')
  const gradientId = useId().replaceAll(':', '')
  const names = exerciseNames(programs)
  const selected = names.includes(name) ? name : programs[0]?.exercises[0]?.name.trim() || names[0] || ''
  const points = performancePoints(programs, selected)
  const volumes = compact ? Object.entries(programs.flatMap(p => p.exercises.filter(e => e.result?.completed).map(e => e.result)).reduce((acc, r) => {
    acc[r.performedDate] = (acc[r.performedDate] ?? 0) + r.sets * r.repetitions * Number(r.weightKg)
    return acc
  }, {})).sort(([a], [b]) => a.localeCompare(b)).map(([date, volume]) => ({ id: date, date, volume })) : points
  const first = points[0], last = points.at(-1)
  const max = Math.max(10, Math.ceil(Math.max(0, ...points.map(p => p.weight)) / 10) * 10)
  const coords = points.map((p, i) => [55 + i * 550 / Math.max(1, points.length - 1), 175 - p.weight / max * 145])
  return <section className={`coaching-card coaching-performance${compact ? ' sport-compact-performance' : ''}`}><div className="coaching-section-heading"><h2>{compact ? 'Ma progression' : 'Évolution des performances'}</h2>
    {names.length > 0 && <label><span className="coaching-sr-only">Exercice à comparer</span><select value={selected} onChange={e => setName(e.target.value)}>{names.map(n => <option key={n}>{n}</option>)}</select></label>}</div>
    <p className="coaching-muted">Comparez vos charges réalisées pour le même exercice. Seuls les résultats marqués terminés sont inclus. Une charge plus élevée ne signifie pas, à elle seule, une meilleure qualité d’exécution.</p>
    {!points.length ? <div className="coaching-chart-empty"><TrainingIcon name="chart" /><p>Les performances apparaîtront après le premier exercice terminé.</p></div> : <>
      <svg className="coaching-chart" viewBox="0 0 640 215" role="img" aria-label={`${selected} : de ${first.weight} à ${last.weight} kg. Les valeurs sont disponibles dans le tableau de résultats.`}>
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff7900" stopOpacity=".38" /><stop offset="100%" stopColor="#ff7900" stopOpacity=".02" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map(i => <g key={i}><text x="2" y={179 - i * 36.25}>{max * i / 4} kg</text><line x1="55" y1={175 - i * 36.25} x2="605" y2={175 - i * 36.25} stroke="currentColor" opacity=".12" /></g>)}
        {coords.length > 1 && <polygon points={`55,175 ${coords.map(p => p.join(',')).join(' ')} 605,175`} fill={`url(#${gradientId})`} />}
        <polyline fill="none" stroke="#ff7900" strokeWidth="3" points={coords.map(p => p.join(',')).join(' ')} />
        {points.map((p, i) => <circle key={p.id} cx={coords[i][0]} cy={coords[i][1]} r="4.5" fill="#ff7900"><title>{dateLabel(p.date)} : {p.weight} kg</title></circle>)}
        <text x="55" y="205">{dateLabel(first.date)}</text>{points.length > 1 && <text x="605" y="205" textAnchor="end">{dateLabel(last.date)}</text>}
      </svg>
      <div className="sport-volume"><h3>{compact ? 'Volume d’entraînement par jour' : 'Volume réalisé par résultat'}</h3><p className="coaching-muted">Séries × répétitions × charge. {compact ? 'Somme de tous les exercices terminés, regroupés par date réelle.' : 'Travail enregistré pour cet exercice.'}</p>
        {compact ? <svg className="sport-volume-chart" viewBox="0 0 320 150" role="img" aria-label="Volume réalisé par date, en kilogrammes"><line x1="15" x2="305" y1="120" y2="120" stroke="currentColor" opacity=".2" />{volumes.map((point, index) => {
          const slot = 280 / Math.max(volumes.length, 1), height = point.volume / Math.max(1, ...volumes.map(p => p.volume)) * 90
          return <g key={point.id}><rect x={20 + index * slot} y={120 - height} width={Math.min(40, slot * .65)} height={height} rx="4" fill="#ff7900" tabIndex="0" aria-label={`${dateLabel(point.date)} : ${point.volume} kg`}><title>{dateLabel(point.date)} : {point.volume.toLocaleString('fr-FR')} kg</title></rect><text x={20 + index * slot} y="139">{point.date.slice(8)}/{point.date.slice(5, 7)}</text><text x={20 + index * slot} y={Math.max(14, 113 - height)}>{point.volume.toLocaleString('fr-FR')}</text></g>
        })}</svg> : <div className="sport-volume-bars">{volumes.map(point => <div key={point.id}><span>{dateLabel(point.date)}</span><meter min="0" max={Math.max(1, ...volumes.map(p => p.volume))} value={point.volume}>{point.volume} kg</meter><strong>{point.volume.toLocaleString('fr-FR')} kg</strong></div>)}</div>}
      </div>
      <div className="coaching-comparison"><span>Première charge <strong>{first.weight} kg</strong></span><span>Dernière charge <strong>{last.weight} kg</strong></span><span title="Différence entre la dernière et la première charge terminée pour cet exercice">Évolution <strong>{last.weight - first.weight > 0 ? '+' : ''}{(last.weight - first.weight).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kg</strong>{first.weight > 0 && points.length > 1 && <small>{((last.weight - first.weight) * 100 / first.weight).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %</small>}</span></div>
      {points.length < 2 && <p className="coaching-muted">Un deuxième résultat permettra de comparer la progression.</p>}
      <details className="coaching-results-table"><summary>Voir les résultats détaillés</summary><div className="coaching-table-wrap"><table><caption>Résultats terminés — {selected}</caption><thead><tr><th scope="col">Date</th><th scope="col">Charge</th><th scope="col">Volume¹</th></tr></thead><tbody>{points.map(p => <tr key={p.id}><td>{dateLabel(p.date)}</td><td>{p.weight} kg</td><td>{p.volume.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kg</td></tr>)}</tbody></table></div><p className="coaching-muted">¹ Séries × répétitions × poids utilisé.</p></details>
    </>}
  </section>
}
