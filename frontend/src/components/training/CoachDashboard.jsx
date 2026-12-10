import { useState } from 'react'
import { averageProgress, completion, dateLabel, todayParis } from '../../utils/trainingProgress.js'
import { TrainingPerformance } from './TrainingInsights.jsx'
import TrainingIcon from './TrainingIcon.jsx'

const initials = name => name.trim().split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()
export default function CoachDashboard({ members, programs, busy, onView, onCreate, onProgram, onMember }) {
  const [memberId, setMemberId] = useState('')
  const selectedMember = members.find(m => String(m.id) === memberId) || members[0]
  const selectedPrograms = programs.filter(p => p.memberId === selectedMember?.id)
  const today = todayParis()
  const monday = new Date(`${today}T12:00:00Z`)
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
  const weekStart = monday.toISOString().slice(0, 10)
  const end = new Date(monday); end.setUTCDate(end.getUTCDate() + 7)
  const weekEnd = end.toISOString().slice(0, 10)
  const upcoming = programs.filter(p => p.scheduledDate >= today).toSorted((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)).slice(0, 3)
  const recent = programs.toSorted((a, b) => b.id - a.id).slice(0, 2)
  const progress = averageProgress(programs)
  const stats = [
    ['members', members.length, 'Adhérents suivis'],
    ['dumbbell', programs.filter(p => completion([p]).percent < 100).length, 'Programmes à poursuivre'],
    ['calendar', programs.filter(p => p.scheduledDate >= weekStart && p.scheduledDate < weekEnd).length, 'Séances cette semaine'],
    ['chart', progress == null ? '—' : `${progress > 0 ? '+' : ''}${progress.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`, 'Progression moyenne des charges'],
  ]
  return <div className="coach-dashboard-premium">
    <div className="coach-dashboard-stats">{stats.map(([icon, value, label]) => <div className="coaching-metric" key={icon}><span className="coaching-metric-icon"><TrainingIcon name={icon} /></span><div><strong>{value}</strong><span>{label}</span></div></div>)}</div>
    <div className="coach-dashboard-columns">
      <section className="coaching-card coach-dashboard-members"><div className="coaching-section-heading"><h2>Mes adhérents</h2><button className="coaching-text-button" onClick={() => onView('members')}>Voir tous <TrainingIcon name="right" /></button></div>
        {members.slice(0, 4).map(m => { const list = programs.filter(p => p.memberId === m.id), done = completion(list); return <button className="coach-dashboard-member" key={m.id} onClick={() => onMember(m.id)}><span className="coaching-avatar">{initials(m.displayName)}</span><span><strong>{m.displayName}</strong><small>{list.length} programme(s) · {done.percent}% des exercices</small><progress value={done.done} max={done.total || 1} aria-label={`Exercices terminés de ${m.displayName}`} /></span><TrainingIcon name="right" /></button> })}
        {!members.length && <p className="coaching-muted">Aucun adhérent rattaché. Les rattachements sont gérés par l’administration.</p>}
      </section>
      <div className="coach-dashboard-center">
        <section className="coaching-card"><div className="coaching-section-heading"><h2>Programmes récents</h2><button className="coaching-text-button" disabled={busy || !members.length} onClick={onCreate}>Créer un programme <TrainingIcon name="plus" /></button></div>{recent.map((p, index) => <button className="coach-program-tile" key={p.id} onClick={() => onProgram(p.id)}><img src={`/images/coaching/${index ? 'programme-forme' : 'programme-force'}.webp`} alt="" /><span><strong>{p.title}</strong><small>{p.memberName}</small><small>{dateLabel(p.scheduledDate)} · {p.exercises.length} exercices</small></span><TrainingIcon name="right" /></button>)}{!recent.length && <p className="coaching-muted">Aucun programme créé pour le moment.</p>}</section>
        <section className="coach-dashboard-analysis"><label className="coach-analysis-selector">Performances de l’adhérent<select value={selectedMember?.id || ''} onChange={e => setMemberId(e.target.value)}>{members.map(m => <option key={m.id} value={m.id}>{m.displayName}</option>)}</select></label><TrainingPerformance programs={selectedPrograms} compact /></section>
      </div>
      <div className="coach-dashboard-right">
        <section className="coaching-card"><div className="coaching-section-heading"><h2>Prochaines séances</h2><button className="coaching-text-button" onClick={() => onView('calendar')}>Calendrier <TrainingIcon name="right" /></button></div>{upcoming.map(p => <button className="coaching-agenda-event" key={p.id} onClick={() => onProgram(p.id)}><TrainingIcon name="calendar" /><span><strong>{p.title}</strong><span>{p.memberName}</span><span>{dateLabel(p.scheduledDate)}</span></span><TrainingIcon name="right" /></button>)}{!upcoming.length && <p className="coaching-muted">Aucune séance à venir.</p>}</section>
        <section className="coaching-card coach-quick-actions"><h2>Actions rapides</h2>{[['Créer un programme', 'dumbbell', onCreate], ['Consulter les dossiers', 'members', () => onView('members')], ['Analyser les progrès', 'chart', () => onView('performance')]].map(([label, icon, action]) => <button key={label} className="coaching-agenda-event" disabled={busy || !members.length} onClick={action}><TrainingIcon name={icon} /><span>{label}</span><TrainingIcon name="right" /></button>)}</section>
      </div>
    </div>
  </div>
}
