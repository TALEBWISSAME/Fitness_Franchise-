import { useEffect, useState } from 'react'
import { readCoachMembers } from '../coachApi.js'
import './CoachPage.css'

export default function CoachPage({ user }) {
  const [members, setMembers] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    readCoachMembers(controller.signal).then(setMembers).catch(() => {
      if (!controller.signal.aborted) setError('Impossible de charger les adhérents attribués.')
    })
    return () => controller.abort()
  }, [])

  return (
    <section className="card coach-page" aria-labelledby="coach-title">
      <h1 id="coach-title">Espace coach</h1>
      <dl>
        <dt>Nom d’affichage</dt>
        <dd>{user.displayName}</dd>
        <dt>Adresse e-mail</dt>
        <dd>{user.email}</dd>
      </dl>
      <h2>Mes adhérents attribués</h2>
      {error && <p className="ui-error" role="alert">{error}</p>}
      {!members && !error && <p role="status">Chargement des adhérents…</p>}
      {members?.length === 0 && <p role="status">Aucun adhérent ne vous est actuellement attribué.</p>}
      {members?.length > 0 && <ul className="coach-assigned-members">
        {members.map(member => <li key={member.id}>
          <strong>{[member.firstName, member.lastName].filter(Boolean).join(' ') || member.displayName}</strong>
          <span>{member.email}</span>
        </li>)}
      </ul>}
    </section>
  )
}
