import { useId } from 'react'
import TrophyMedal, { TrophyStateIcon } from './TrophyMedal.jsx'
import { trophyDate, trophyProgress } from '../utils/badgeTrophies.js'
import './SportBadges.css'

export default function BadgeShowcase({ data, celebration, children }) {
  const id = useId()
  const next = data.badges.find(badge => !badge.unlocked)
  const complete = !next
  const target = next ?? data.badges[data.badges.length - 1]
  const progress = trophyProgress(data, target)
  const earned = data.badges.filter(badge => badge.unlocked).length
  return <section className="profile-form sport-badges" aria-labelledby={`${id}-title`}>
    <header className="trophy-section-heading"><h2 id={`${id}-title`}>Mes badges</h2>
      {data.completionAvailable && <span className="trophy-collection-count">{earned} / {data.badges.length} trophées obtenus</span>}</header>
    {children}
    <div className="trophy-live-region" role="status" aria-live="polite" aria-atomic="true">{celebration && <div className="trophy-celebration" key={celebration.id}>
      <div className="trophy-celebration-art"><TrophyMedal code={celebration.badges[0].code} shine />
        <div className="trophy-particles" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--particle-angle': `${i * 45}deg`, '--particle-delay': `${i * 35}ms` }} />)}</div></div>
      <div><strong>Trophée débloqué</strong><p>{celebration.badges.map(badge => badge.name).join(' · ')}</p><span>Une séance de plus. Un cap franchi.</span></div>
    </div>}</div>
    <article className="trophy-spotlight" aria-labelledby={`${id}-next`}>
      <div className="trophy-spotlight-art"><TrophyMedal code={target.code} /></div>
      <div className="trophy-spotlight-content">
        <h3 id={`${id}-next`}>{complete ? 'Collection complète' : 'Prochain trophée'}</h3>
        <p className="trophy-target-name">{complete ? 'Trois trophées. Une belle régularité.' : target.name}</p>
        {data.completionAvailable ? complete ? <p className="trophy-spotlight-note">Tous vos trophées sont acquis. Continuez à écrire votre parcours.</p> : <>
          <p className="trophy-goal">Palier : {target.threshold} séance{target.threshold > 1 ? 's' : ''} terminée{target.threshold > 1 ? 's' : ''}</p>
          {progress && <><progress className="trophy-progress" max={target.threshold} value={progress.completed} aria-label={`Progression vers ${target.name}`} />
            <p className="trophy-progress-copy"><strong>{progress.completed} sur {target.threshold}</strong><span>Encore {progress.remaining} séance{progress.remaining > 1 ? 's' : ''}</span></p></>}
        </> : <p className="badge-dependency" role="status">Suivi des séances indisponible.</p>}
      </div>
    </article>
    <div className="trophy-collection-heading"><h3>Votre collection</h3></div>
    <div className="sport-badge-grid">{data.badges.map(badge => {
      const date = badge.unlocked ? trophyDate(badge.acquiredAt) : null
      const position = trophyProgress(data, badge)
      const fresh = celebration?.badges.some(unlocked => unlocked.code === badge.code)
      return <article className={`sport-badge-card${fresh ? ' trophy-just-unlocked' : ''}`} key={badge.code} data-unlocked={badge.unlocked} aria-labelledby={`${id}-${badge.code}`}>
        <div className="trophy-card-top"><span className="badge-state"><TrophyStateIcon unlocked={badge.unlocked} />{badge.unlocked ? 'Obtenu' : 'Verrouillé'}</span></div>
        <TrophyMedal code={badge.code} muted={!badge.unlocked} shine={fresh} />
        <h4 id={`${id}-${badge.code}`}>{badge.name}</h4>
        <p className="trophy-criterion">{badge.threshold} séance{badge.threshold > 1 ? 's' : ''} terminée{badge.threshold > 1 ? 's' : ''}</p>
        {badge.unlocked ? date && <p className="trophy-earned-date">Obtenu le <time dateTime={badge.acquiredAt}>{date}</time></p>
          : position ? <div className="trophy-card-progress"><progress className="trophy-progress" max={badge.threshold} value={position.completed} aria-label={`Progression ${badge.name}`} /><p>{position.completed} sur {badge.threshold} séances terminées</p></div>
            : <p className="trophy-pending">Suivi à venir</p>}
      </article>
    })}</div>
    <p className="trophy-footer-note">Seules les séances terminées comptent. Vos trophées obtenus restent acquis.</p>
  </section>
}
