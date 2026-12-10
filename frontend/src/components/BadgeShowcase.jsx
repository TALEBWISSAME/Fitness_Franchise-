import { useId, useState } from 'react'
import TrophyMedal, { TrophyStateIcon } from './TrophyMedal.jsx'
import BadgeCelebration from './BadgeCelebration.jsx'
import { trophyDate, trophyProgress } from '../utils/badgeTrophies.js'
import './SportBadges.css'

export default function BadgeShowcase({ data, celebration, onDismiss = () => {}, children, initialCollection = false, compactProfile = false, deduplicated = false, progressCard = false }) {
  const id = useId()
  const [collection, setCollection] = useState(initialCollection)
  const [filter, setFilter] = useState('ALL')
  const [descending, setDescending] = useState(false)
  const badges = [...data.badges].sort((a, b) => a.threshold - b.threshold)
  const next = badges.find(badge => !badge.unlocked)
  const complete = !next
  const target = next ?? badges[badges.length - 1]
  const progress = trophyProgress(data, target)
  const earned = badges.filter(badge => badge.unlocked).length
  const known = data.completionAvailable || earned > 0
  const visible = badges.filter(badge => filter === 'ALL' || (filter === 'EARNED' ? badge.unlocked : !badge.unlocked))
  if (descending) visible.reverse()
  function openCollection() {
    if (compactProfile) {
      document.getElementById(`${id}-collection`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      return
    }
    setCollection(true); setFilter('ALL')
  }
  function card(badge) {
    const date = badge.unlocked ? trophyDate(badge.acquiredAt) : null
    const position = trophyProgress(data, badge)
    const displayDate=progressCard && date ? new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeZone:'Europe/Paris'}).format(new Date(badge.acquiredAt)) : date
    return <article className="sport-badge-card" key={badge.code} data-unlocked={badge.unlocked} aria-labelledby={`${id}-${badge.code}`}>
      <TrophyMedal code={badge.code} muted={!badge.unlocked} /><h4 id={`${id}-${badge.code}`}>{badge.name}</h4>
      <p className="trophy-criterion">{badge.threshold} séance{badge.threshold > 1 ? 's' : ''} terminée{badge.threshold > 1 ? 's' : ''}</p>
      <span className="badge-state"><TrophyStateIcon unlocked={badge.unlocked} />{badge.unlocked ? 'Obtenu' : known ? 'Verrouillé' : 'État non vérifié'}</span>
      {badge.unlocked ? date && <p className="trophy-earned-date">Obtenu le <time dateTime={badge.acquiredAt}>{displayDate}</time></p> : compactProfile ? null : position ? <div className="trophy-card-progress"><progress className="trophy-progress" max={badge.threshold} value={position.completed} aria-label={`Progression ${badge.name}`} /><p>{position.completed} sur {badge.threshold} séances terminées</p></div> : <p className="trophy-pending">Progression indisponible</p>}
    </article>
  }
  const celebrationDialog = celebration && <BadgeCelebration key={celebration.id} celebration={celebration} onClose={onDismiss} onCollection={openCollection} />
  if(progressCard) return <section id="profil-badges" tabIndex={-1} className="profile-form sport-badges sport-progress-card" aria-labelledby={`${id}-title`}>
    <header className="sport-progress-heading"><p className="badge-kicker">VOTRE PARCOURS</p><h2 id={`${id}-title`}>Ma progression sportive</h2></header>
    <div className="sport-progress-numbers"><div><strong>{data.completionAvailable ? data.completedSessions : '—'}</strong><span>Séances terminées</span></div><p>{known ? `${earned} / ${badges.length}` : '—'} <span>trophées obtenus</span></p></div>
    <div className="sport-badge-grid" id={`${id}-collection`}>{badges.map(card)}</div>
    <section className="sport-progress-next" aria-label={complete?'Collection complète':'Prochain trophée'}><p className="badge-kicker">{complete?'Collection complète':'Prochain trophée'}</p><h3>{complete?'Tous vos trophées sont acquis':target.name}</h3>{!complete && <p className="sport-progress-threshold">Palier : {target.threshold} séance{target.threshold>1?'s':''} terminée{target.threshold>1?'s':''}</p>}{progress && !complete && <><progress className="trophy-progress" max={target.threshold} value={progress.completed} aria-label={`Progression vers ${target.name}`} /><p><strong>{progress.completed} sur {target.threshold}</strong> · Encore {progress.remaining} séance{progress.remaining>1?'s':''}</p></>}</section>
    {!data.completionAvailable && <p className="badge-dependency" role="status">Le suivi des trophées sera disponible après l’intégration des séances terminées. Aucune progression estimée n’est affichée.</p>}
    {children}
    <p className="sport-progress-note">Seules les séances réellement terminées comptent. Les trophées obtenus et leurs dates restent conservés après une correction.</p>
    {celebrationDialog}
  </section>
  return <section className={`profile-form sport-badges${compactProfile ? ' sport-badges-compact' : ''}`} aria-labelledby={`${id}-title`}>
    {compactProfile ? <header className="badge-compact-heading"><h2 id={`${id}-title`}>Mes badges</h2><p>Chaque séance terminée vous rapproche du prochain trophée.</p></header> : <>
    <header className="badge-editorial-banner"><img src="/images/home-premium/hero.png" alt="" /><div><p className="badge-kicker">FITNESS FRANCHISE · MES BADGES</p><h2 id={`${id}-title`}>{collection ? <>Ma collection de <span>badges</span></> : <>Mes récompenses <span>sportives</span></>}</h2><p>{collection ? 'Votre parcours, un trophée après l’autre.' : 'Progressez, relevez des défis et célébrez vos séances terminées.'}</p></div></header>
    <nav className="badge-local-tabs" aria-label="Rubriques des badges"><button type="button" className="profile-cancel-button" aria-pressed={!collection} onClick={() => setCollection(false)}>Mes récompenses</button><button type="button" className="profile-cancel-button" aria-pressed={collection} onClick={openCollection}>Ma collection</button></nav>
    </>}

    {children}
    {!data.completionAvailable && <p className="badge-dependency" role="status">Le suivi des trophées sera disponible après l’intégration des séances terminées. Aucune progression estimée n’est affichée.</p>}
    {(compactProfile || !collection) && <><div className="badge-statistics"><div><span>Badges obtenus</span><strong>{known ? earned : '—'}</strong></div><div><span>À débloquer</span><strong>{known ? badges.length - earned : '—'}</strong></div><div><span>Séances terminées</span><strong>{data.completionAvailable ? data.completedSessions : '—'}</strong></div></div>
      <article className="trophy-spotlight"><div className="trophy-spotlight-content"><p className="badge-kicker">{complete ? 'Collection complète' : 'Prochain trophée'}</p><h3>{complete ? 'Trois trophées. Un beau parcours.' : target.name}</h3>{progress && !complete && <><progress className="trophy-progress" max={target.threshold} value={progress.completed} aria-label={`Progression vers ${target.name}`} /><p><strong>{progress.completed} sur {target.threshold}</strong> · Encore {progress.remaining} séance{progress.remaining > 1 ? 's' : ''}</p></>}{complete && <p>Tous vos trophées sont acquis. Continuez à écrire votre parcours.</p>}</div>
      {!compactProfile && !deduplicated && <ol className="badge-milestones">{badges.map(badge => <li key={badge.code}><TrophyMedal code={badge.code} muted={!badge.unlocked} /><strong>{badge.threshold} séance{badge.threshold > 1 ? 's' : ''}</strong><span>{badge.unlocked ? 'Obtenu' : known ? 'À débloquer' : 'Suivi à venir'}</span></li>)}</ol>}</article>
      {compactProfile ? <h3 className="badge-compact-collection-title" id={`${id}-collection`}>Les trois trophées</h3> : <div className="trophy-collection-heading"><h3>Ma collection de badges</h3><button className="badge-text-button" type="button" onClick={openCollection}>Voir toute la collection →</button></div>}<div className="sport-badge-grid">{badges.map(card)}</div></>}

    {!compactProfile && collection && <><div className="badge-collection-toolbar"><div className="badge-filters" aria-label="Filtrer les badges">{[['ALL', 'Tous', badges.length], ['EARNED', 'Obtenus', known ? earned : '—'], ['LOCKED', 'À débloquer', known ? badges.length - earned : '—']].map(([key, label, count]) => <button className="profile-cancel-button" type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} ({count})</button>)}</div><label>Ordre de progression<select value={descending ? 'DESC' : 'ASC'} onChange={event => setDescending(event.target.value === 'DESC')}><option value="ASC">Du premier au dernier palier</option><option value="DESC">Du dernier au premier palier</option></select></label></div><div className="sport-badge-grid">{visible.map(card)}</div>{!visible.length && <p className="badge-empty">{known ? filter === 'EARNED' ? 'Votre premier trophée vous attend. Chaque séance terminée vous rapproche du prochain palier.' : 'Votre collection est complète : tous les trophées sont obtenus.' : 'Les récompenses ne peuvent pas encore être vérifiées.'}</p>}</>}
    <p className="trophy-footer-note">Seules les séances réellement terminées comptent. La progression actuelle peut évoluer après une correction ; les trophées déjà obtenus et leurs dates restent conservés.</p>
    {celebrationDialog}
  </section>
}
