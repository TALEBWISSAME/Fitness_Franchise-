import { lazy, Suspense, useRef, useState } from 'react'
import BrandMark from '../BrandMark.jsx'
import TrainingIcon from './TrainingIcon.jsx'
import ProgramForm from './ProgramForm.jsx'
import ExerciseResult from './ExerciseResult.jsx'
const BadgeSessionControls = lazy(() => import('../BadgeSessionControls.jsx'))
import { TrainingCalendar, TrainingPerformance } from './TrainingInsights.jsx'
import { averageProgress, completion, dateLabel } from '../../utils/trainingProgress.js'

const CoachHealthView = lazy(() => import('../CoachHealthView.jsx'))

const initials = name => (name || '?').trim().split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()
const navItems = [['dashboard', 'Tableau de bord', 'dashboard'], ['members', 'Mes adhérents', 'members'], ['programs', 'Programmes', 'program'], ['performance', 'Suivi des performances', 'chart'], ['calendar', 'Calendrier', 'calendar']]

export default function TrainingWorkspace({ context, programs, user, busy, error, notice, onNavigate, onRefresh, onLogout, onCreate, onResult }) {
  const [view, setView] = useState('dashboard')
  const [memberId, setMemberId] = useState('')
  const [programId, setProgramId] = useState(null)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const heading = useRef(null)
  const formStart = useRef(null)
  const coach = context?.role === 'COACH'
  const allowed = context && ['COACH', 'MEMBER'].includes(context.role)
  const members = context?.members || []
  const search = query.trim().toLocaleLowerCase('fr')
  const filteredMembers = members.filter(m => m.displayName.toLocaleLowerCase('fr').includes(search) || programs.some(p => p.memberId === m.id && p.title.toLocaleLowerCase('fr').includes(search)))
  const member = coach ? filteredMembers.find(m => String(m.id) === memberId) || filteredMembers[0] : { id: user.id, displayName: user.displayName }
  const visible = coach ? programs.filter(p => p.memberId === member?.id) : programs
  const filteredPrograms = visible.filter(p => !search || p.title.toLocaleLowerCase('fr').includes(search) || p.memberName.toLocaleLowerCase('fr').includes(search))
  const current = filteredPrograms.find(p => p.id === programId) || filteredPrograms[0]
  const totals = completion(programs)
  const progress = averageProgress(programs)
  const activePrograms = programs.filter(p => completion([p]).percent < 100).length
  const completePrograms = programs.filter(p => p.exercises.length && completion([p]).percent === 100).length
  const items = coach ? navItems : [['dashboard', 'Mon programme', 'program'], ['programs', 'Mes entraînements', 'dumbbell'], ['performance', 'Mes progrès', 'chart'], ['calendar', 'Mon calendrier', 'calendar']]
  const title = coach ? ({ dashboard: 'Tableau de bord Coach', members: 'Mes adhérents', programs: 'Programmes sportifs', performance: 'Suivi des performances', calendar: 'Calendrier des entraînements' })[view]
    : ({ dashboard: 'Mon programme sportif', programs: 'Mes entraînements', performance: 'Mes progrès sportifs', calendar: 'Mon calendrier' })[view]

  function navigate(next) {
    setView(next); setMenuOpen(false)
    requestAnimationFrame(() => heading.current?.focus())
  }
  function selectProgram(id) { setProgramId(id); navigate('programs') }
  function newProgram() {
    setCreating(true)
    requestAnimationFrame(() => formStart.current?.querySelector('select')?.focus())
  }

  return <div className="coaching-workspace" aria-busy={busy}>
    <aside className="coaching-sidebar" data-open={menuOpen} id="coaching-navigation" aria-label={coach ? 'Navigation coach' : 'Navigation entraînements'}>
      <button className="coaching-brand" type="button" onClick={() => onNavigate('home')} aria-label="Fitness Franchise — Accueil"><BrandMark /></button>
      <div className="coaching-role"><TrainingIcon name={coach ? 'profile' : 'dumbbell'} /><strong>{coach ? 'Espace Coach' : 'Espace Adhérent'}</strong></div>
      <nav aria-label="Navigation de votre espace sportif">{items.map(([key, label, icon]) => <button key={key} type="button" className="coaching-nav-link" aria-current={view === key ? 'page' : undefined} onClick={() => navigate(key)}><TrainingIcon name={icon} /><span>{label}</span></button>)}</nav>
      <div className="coaching-sidebar-links"><button type="button" className="coaching-nav-link" onClick={() => onNavigate('activities')}><TrainingIcon name="dumbbell" />Mes séances</button><button type="button" className="coaching-nav-link" onClick={() => onNavigate('profile')}><TrainingIcon name="profile" />Mon profil</button></div>
      <div className="coaching-sidebar-bottom"><button type="button" className="coaching-nav-link" onClick={() => onNavigate('home')}><TrainingIcon name="home" />Accueil</button>
        {logoutError && <p role="alert">{logoutError}</p>}
        <button className="coaching-nav-link coaching-logout" type="button" disabled={loggingOut || busy} onClick={async () => {
          setLoggingOut(true); setLogoutError('')
          try { await onLogout() } catch { setLogoutError('Déconnexion impossible. Réessayez.'); setLoggingOut(false) }
        }}><TrainingIcon name="logout" />{loggingOut ? 'Déconnexion…' : 'Déconnexion'}</button></div>
    </aside>
    <div className="coaching-main-column">
      <header className="coaching-topbar"><button type="button" className="coaching-mobile-menu coaching-icon-button" aria-expanded={menuOpen} aria-controls="coaching-navigation" aria-label={menuOpen ? 'Fermer la navigation' : 'Ouvrir la navigation'} onClick={() => setMenuOpen(!menuOpen)}><TrainingIcon name="menu" /></button>
        <label className="coaching-search"><TrainingIcon name="search" /><span className="coaching-sr-only">{coach ? 'Rechercher un adhérent ou un programme' : 'Rechercher un programme'}</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={coach ? 'Rechercher un adhérent, un programme…' : 'Rechercher un programme…'} /></label>
        <button className="coaching-account" type="button" onClick={() => onNavigate('profile')}><span className="coaching-avatar small">{initials(user.displayName)}</span><span>{user.displayName}<small>{coach ? 'Coach' : 'Adhérent'}</small></span></button>
      </header>
      <div className="coaching-page"><header className="coaching-heading"><div><h1 tabIndex={-1} ref={heading}>{title}</h1><p>{coach ? 'Suivi des adhérents et programmes d’entraînement' : 'Vos entraînements personnalisés et votre progression, au même endroit.'}</p></div>
        <button type="button" className="button-outline" disabled={busy} onClick={onRefresh}>Actualiser</button></header>
        {error && <p role="alert" className="coaching-error">{error}</p>}{notice && <p role="status" className="coaching-notice">{notice}</p>}
        {context && !allowed && <p className="coaching-empty">Cet espace est réservé aux coachs et aux adhérents.</p>}
        {allowed && <>
          <div className="coaching-metrics">
            <Metric icon={coach ? 'members' : 'program'} label={coach ? 'Adhérents accompagnés' : 'Mes programmes'} value={coach ? members.length : programs.length} hint={coach ? 'Attribués à votre compte' : 'Préparés par votre coach'} />
            <Metric icon="dumbbell" label="Programmes en cours" value={activePrograms} hint="Avec des exercices à terminer" />
            <Metric icon="program" label="Entraînements terminés" value={completePrograms} hint={`${totals.done} exercice${totals.done > 1 ? 's' : ''} terminé${totals.done > 1 ? 's' : ''}`} />
            <Metric icon="chart" label="Progression des charges" value={progress === null ? '—' : `${progress > 0 ? '+' : ''}${progress.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}%`} hint={progress === null ? 'Deux résultats comparables requis' : 'Moyenne des évolutions par exercice'} />
          </div>
          {creating && coach && members.length > 0 && <div ref={formStart}><ProgramForm members={members} initialMember={member?.id} busy={busy} onCancel={() => setCreating(false)} onSave={async draft => {
            const ok = await onCreate(draft)
            if (ok) { setMemberId(String(draft.memberId)); setProgramId(ok.id || null); setCreating(false); setQuery(''); navigate('programs') }
            return ok
          }} /></div>}
          <div className={`coaching-content-grid${coach ? '' : ' coaching-member-grid'}${view === 'performance' || view === 'calendar' ? ' coaching-content-focused' : ''}`}>
            {coach && <section className="coaching-card coaching-member-list"><div className="coaching-section-heading"><h2>Mes adhérents <span>({members.length})</span></h2><TrainingIcon name="members" /></div>
              {!members.length && <p className="coaching-empty">Aucun adhérent attribué pour le moment. Leur rattachement permettra de créer vos premiers programmes.</p>}
              {members.length > 0 && !filteredMembers.length && <p className="coaching-muted">Aucun adhérent ne correspond à votre recherche.</p>}
              {filteredMembers.map(m => {
                const list = programs.filter(p => p.memberId === m.id), done = completion(list)
                return <button key={m.id} type="button" className="coaching-member-button" disabled={busy} aria-pressed={member?.id === m.id} onClick={() => { setMemberId(String(m.id)); setProgramId(null) }}>
                  <span className="coaching-avatar">{initials(m.displayName)}</span><span><strong>{m.displayName}</strong><small>{list[0]?.title || 'Aucun programme'}</small><small>{done.total ? `${done.percent}% des exercices terminés` : 'À accompagner'}</small></span></button>
              })}
            </section>}
            {(view === 'dashboard' || view === 'members' || view === 'programs') && <section className="coaching-card coaching-program-panel">
              <div className="coaching-member-heading"><span className="coaching-avatar large">{initials(member?.displayName)}</span><div><h2>{member?.displayName || 'Aucun adhérent sélectionné'}</h2><p>{coach ? 'Dossier d’entraînement' : 'Mon accompagnement sportif'}</p></div>
                {coach && <button type="button" className="button-primary" disabled={!member || busy} onClick={newProgram}><TrainingIcon name="plus" />Nouveau programme</button>}</div>
              <div className="coaching-tabs" aria-label="Vues de l’adhérent"><button type="button" aria-current="page" onClick={() => navigate('programs')}><TrainingIcon name="dumbbell" />Programme</button><button type="button" onClick={() => navigate('performance')}><TrainingIcon name="chart" />Performances</button><button type="button" onClick={() => navigate('calendar')}><TrainingIcon name="calendar" />Calendrier</button></div>
              {filteredPrograms.length > 0 && <label className="coaching-program-select">Programme à consulter<select value={current?.id || ''} onChange={e => setProgramId(Number(e.target.value))}>{filteredPrograms.map(p => <option value={p.id} key={p.id}>{p.title} — {dateLabel(p.scheduledDate)}</option>)}</select></label>}
              {current ? <ProgramDetail key={current.id} program={current} coach={coach} busy={busy} onResult={onResult} /> : <div className="coaching-program-empty"><TrainingIcon name="dumbbell" /><h3>{search ? 'Aucun programme correspondant' : 'Un nouvel entraînement commence ici'}</h3><p>{coach ? 'Créez un programme personnalisé pour cet adhérent.' : 'Les programmes préparés par votre coach apparaîtront ici.'}</p></div>}
            {coach && member && <Suspense fallback={<p role="status">Chargement des informations partagées…</p>}><CoachHealthView key={member.id} selectedMemberId={member.id} /></Suspense>}
            </section>}
            <div className="coaching-insights" key={member?.id || 'empty'}>
              {view !== 'calendar' && <TrainingPerformance programs={visible} />}
              {view !== 'performance' && <TrainingCalendar programs={visible} onSelectProgram={selectProgram} />}
            </div>
          </div>
        </>}
      </div>
    </div>
  </div>
}

function Metric({ icon, label, value, hint }) {
  return <div className="coaching-metric"><span className="coaching-metric-icon"><TrainingIcon name={icon} /></span><div><span>{label}</span><strong>{value}</strong><small>{hint}</small></div></div>
}

function ProgramDetail({ program, coach, busy, onResult }) {
  const [editing, setEditing] = useState(null)
  const progress = completion([program])
  return <article id={`program-${program.id}`}>
    <div className="coaching-program-title"><h3>{program.title}</h3><time dateTime={program.scheduledDate}><TrainingIcon name="calendar" />{dateLabel(program.scheduledDate)}</time></div>
    <div className="coaching-progress"><progress value={progress.done} max={progress.total || 1} aria-label="Exercices terminés" /><strong>{progress.percent}%</strong></div>
    <p className="coaching-muted">{progress.done} exercice{progress.done > 1 ? 's' : ''} terminé{progress.done > 1 ? 's' : ''} sur {progress.total}</p>
    {!coach && <Suspense fallback={<p role="status">Chargement du suivi des séances…</p>}><BadgeSessionControls programId={program.id} revision={JSON.stringify(program.exercises)} /></Suspense>}
    {program.notes && <p className="coaching-notes">{program.notes}</p>}
    <div className="coaching-table-wrap"><table className="coaching-program-table"><caption>Exercices et objectifs prévus</caption><thead><tr><th scope="col">Exercice</th><th scope="col">Séries</th><th scope="col">Rép.</th><th scope="col">Poids</th><th scope="col">Statut</th>{!coach && <th scope="col">Résultat</th>}</tr></thead>
      <tbody>{program.exercises.map(ex => <tr key={ex.id}><th scope="row"><span className="coaching-exercise-name"><span className="coaching-exercise-symbol"><TrainingIcon name="dumbbell" /></span><span>{ex.name}{ex.result && <small>Réalisé : {ex.result.sets} × {ex.result.repetitions} · {ex.result.weightKg} kg<br />{dateLabel(ex.result.performedDate)}</small>}</span></span></th><td>{ex.sets}</td><td>{ex.repetitions}</td><td>{ex.weightKg} kg</td><td><span className="coaching-exercise-status" data-completed={Boolean(ex.result?.completed)} aria-label={ex.result?.completed ? 'Exercice terminé' : 'Exercice à terminer'}>{ex.result?.completed ? <TrainingIcon name="check" /> : '—'}</span></td>
        {!coach && <td><button className="coaching-text-button" type="button" disabled={busy} aria-expanded={editing === ex.id} onClick={() => setEditing(editing === ex.id ? null : ex.id)}>{editing === ex.id ? 'Fermer' : ex.result ? 'Modifier' : 'Renseigner'}</button></td>}</tr>)}</tbody></table></div>
    {!coach && program.exercises.filter(ex => ex.id === editing).map(ex => <ExerciseResult key={`${ex.id}-${JSON.stringify(ex.result)}`} exercise={ex} coach={false} busy={busy} onSave={result => onResult(ex.id, result)} />)}
  </article>
}
