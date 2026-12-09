import { useEffect, useState } from 'react'
import { getApi, writeApi } from '../api.js'
import BadgeShowcase from './BadgeShowcase.jsx'
import useBadgeCelebration from '../hooks/useBadgeCelebration.js'
import { unavailableTrophies } from '../utils/badgeTrophies.js'

export default function SportBadges({ progressCard = false }) {
  const [result, setResult] = useState({ loading: true, error: '', data: unavailableTrophies() })
  const [eligible,setEligible]=useState(!progressCard)
  const [retry, setRetry] = useState(0)
  const { celebration, observe, dismiss } = useBadgeCelebration()
  useEffect(() => {
    let active = true
    const request=progressCard ? getApi('/training/context').then(context=>{
      if(!active || context.role!=='MEMBER')return null
      setEligible(true)
      return writeApi('/me/badges/sync', {})
    }) : writeApi('/me/badges/sync', {})
    request.then(data => {
      if (active && data) { observe(data); setResult({ loading: false, error: '', data }) }
    }).catch(error => {
      if (active) setResult(previous => ({ loading: false, error: error.status === 404 || error.status >= 500 ? 'Le service de suivi est indisponible pour le moment.'
        : error instanceof TypeError ? 'Le serveur est inaccessible pour le moment.' : error.message,
        data: { ...previous.data, completionAvailable: false, completedSessions: null } }))
    })
    return () => { active = false }
  }, [retry, observe, progressCard])
  useEffect(() => {
    const refresh = () => setRetry(value => value + 1)
    window.addEventListener('badges-updated', refresh)
    return () => window.removeEventListener('badges-updated', refresh)
  }, [])
  if(progressCard && !eligible)return null
  return <BadgeShowcase progressCard={progressCard} compactProfile={progressCard} deduplicated data={result.data} celebration={celebration} onDismiss={dismiss}>
    <div className="trophy-sync" aria-busy={result.loading}>
      {(!progressCard || result.loading || result.error) && <p role="status">{result.loading ? 'Chargement de votre collection…' : result.error || 'Votre collection personnelle, au fil de vos entraînements.'}</p>}
      <button className="profile-cancel-button" type="button" disabled={result.loading} onClick={() => { setResult(previous => ({ ...previous, loading: true, error: '' })); setRetry(value => value + 1) }}>{result.error ? 'Réessayer' : 'Actualiser'}</button>
    </div>
  </BadgeShowcase>
}
