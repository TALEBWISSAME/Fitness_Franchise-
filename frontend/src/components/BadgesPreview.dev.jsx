import { useState } from 'react'
import BadgeShowcase from './BadgeShowcase.jsx'
import useBadgeCelebration from '../hooks/useBadgeCelebration.js'
import { createBadgeDemo, simulateCompletedSession } from '../dev/badgeDemo.js'

export default function BadgesPreview() {
  const [scenario, setScenario] = useState(0)
  const [data, setData] = useState(() => createBadgeDemo())
  const { celebration, observe, reset, dismiss } = useBadgeCelebration(data)
  function choose(count) {
    const next = createBadgeDemo(count)
    setScenario(count); setData(next); reset(next)
  }
  return <div className="app"><main className="member-profile badge-demo-page"><div className="badge-demo-content">
    <header className="badge-demo-header"><strong>FITNESS FRANCHISE</strong><a href="/">Retour au site</a></header>
    <aside className="badge-demo-notice" aria-label="Mode démonstration"><strong>Mode démo · Données fictives</strong><p>Aucun compte requis. État en mémoire uniquement, aucun appel API ni enregistrement dans PostgreSQL.</p></aside>
    <div className="badge-demo-controls">
      <div className="badge-demo-scenario"><label htmlFor="badge-demo-scenario">Scénario de départ</label><select id="badge-demo-scenario" value={scenario} onChange={event => choose(Number(event.target.value))}>
        <option value="0">0 séance terminée</option><option value="4">4 séances terminées</option><option value="9">9 séances terminées</option></select></div>
      <button className="profile-save-button" type="button" disabled={data.badges.every(badge => badge.unlocked)} onClick={() => {
        const next = simulateCompletedSession(data); observe(next); setData(next)
      }}>Simuler une séance terminée</button>
      <button className="profile-cancel-button" type="button" onClick={() => choose(scenario)}>Réinitialiser</button>
    </div>
    <BadgeShowcase data={data} celebration={celebration} onDismiss={dismiss} />
  </div></main></div>
}
