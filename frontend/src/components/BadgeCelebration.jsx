import { useEffect, useId, useRef, useState } from 'react'
import TrophyMedal from './TrophyMedal.jsx'

export default function BadgeCelebration({ celebration, onClose, onCollection, returnFocus }) {
  const dialog = useRef(null)
  const id = useId()
  const [position, setPosition] = useState(0)
  const badge = celebration.badges[position]
  useEffect(() => {
    const element = dialog.current
    const opener = returnFocus ?? document.activeElement
    element.showModal()
    return () => { element.close(); const target = opener?.isConnected && !opener.disabled && opener !== document.body ? opener : document.querySelector('#badge-demo-scenario, .sport-badges .trophy-sync button, .badge-session-panel > button'); target?.focus({ preventScroll: true }) }
  }, [returnFocus])
  function next() { if (position + 1 < celebration.badges.length) setPosition(value => value + 1); else onClose() }
  return <dialog ref={dialog} className="badge-celebration-dialog" aria-labelledby={`${id}-title`} onCancel={event => { event.preventDefault(); onClose() }}>
    <button className="badge-dialog-close" type="button" aria-label="Fermer la célébration" onClick={onClose}>×</button>
    <p className="badge-kicker">UN NOUVEAU CAP FRANCHI</p><h2 id={`${id}-title`}>Nouveau badge <span>débloqué !</span></h2>
    <div className="badge-dialog-medal"><TrophyMedal code={badge.code} shine /><div className="trophy-particles" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--particle-angle': `${i * 45}deg`, '--particle-delay': `${i * 35}ms` }} />)}</div></div>
    <h3>{badge.name}</h3><p className="badge-congratulations">Félicitations !</p><p>{badge.threshold} séance{badge.threshold > 1 ? 's' : ''} terminée{badge.threshold > 1 ? 's' : ''} pour atteindre ce palier.</p>
    <p className="badge-live-message" role="status" aria-live="polite">Trophée débloqué : {celebration.badges.map(item => item.name).join(' · ')}</p>
    {celebration.badges.length > 1 && <p>{position + 1} sur {celebration.badges.length} nouveaux trophées</p>}
    <div className="badge-dialog-actions"><button className="profile-cancel-button" type="button" onClick={() => { onCollection(); onClose() }}>Voir ma collection</button><button className="profile-save-button" type="button" onClick={next}>{position + 1 < celebration.badges.length ? 'Trophée suivant' : 'Continuer'}</button></div>
  </dialog>
}
