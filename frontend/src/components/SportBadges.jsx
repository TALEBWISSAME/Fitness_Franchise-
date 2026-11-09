import { useEffect, useState } from 'react'
import { writeApi } from '../api.js'
import './SportBadges.css'

export default function SportBadges() {
  const [result, setResult] = useState({ loading: true, error: '', data: null })
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    writeApi('/me/badges/sync', {}).then(data => { if (active) setResult({ loading: false, error: '', data }) })
      .catch(error => { if (active) setResult({ loading: false, error: error instanceof TypeError ? 'Le serveur est inaccessible.' : error.message, data: null }) })
    return () => { active = false }
  }, [retry])
  return <section className="profile-form sport-badges" aria-labelledby="sport-badges-title" aria-busy={result.loading}>
    <header className="profile-form-heading"><span className="profile-icon-bubble" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m8 3 4 7 4-7M5 3h5m4 0h5M12 10a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" /></svg></span>
      <div><p className="profile-eyebrow">Votre progression</p><h2 id="sport-badges-title">Mes badges</h2></div></header>
    {result.loading ? <p role="status">Chargement des badges…</p> : result.error ? <div><p className="profile-message profile-message-error" role="alert">{result.error}</p>
      <button className="profile-cancel-button" type="button" onClick={() => { setResult({ loading: true, error: '', data: null }); setRetry(value => value + 1) }}>Réessayer</button></div>
      : <>
        {!result.data.completionAvailable && <p className="badge-dependency" role="status">L’attribution des badges est indisponible : la confirmation des séances terminées n’est pas encore reliée au serveur. Les séances prévues ne sont pas comptées.</p>}
        {result.data.completionAvailable && result.data.completedSessions === 0 && <p className="nutrition-empty">{result.data.badges.some(badge => badge.unlocked)
          ? 'Aucune séance terminée dans votre historique actuel. Vos badges déjà obtenus restent acquis.'
          : 'Aucune séance terminée pour le moment. Votre premier entraînement débloquera votre premier badge.'}</p>}
        <div className="sport-badge-grid">{result.data.badges.map(badge => <article className="sport-badge-card" key={badge.code} data-unlocked={badge.unlocked} aria-labelledby={`badge-${badge.code}`}>
          <span className="badge-medal" aria-hidden="true">{badge.unlocked ? '★' : '◇'}</span>
          <h3 id={`badge-${badge.code}`}>{badge.name}</h3><p>{badge.threshold} séance{badge.threshold > 1 ? 's' : ''} terminée{badge.threshold > 1 ? 's' : ''}</p>
          <span className="badge-state">{badge.unlocked ? 'Obtenu' : 'Verrouillé'}</span>
          {badge.unlocked ? <p>Obtenu le <time dateTime={badge.acquiredAt}>{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date(badge.acquiredAt))}</time></p>
            : result.data.completionAvailable ? <><progress max={badge.threshold} value={Math.min(result.data.completedSessions, badge.threshold)} aria-label={`Progression ${badge.name}`} />
              <p>{Math.min(result.data.completedSessions, badge.threshold)} séance(s) terminée(s) sur {badge.threshold}</p></> : <p>Progression indisponible</p>}
        </article>)}</div>
      </>}
  </section>
}
