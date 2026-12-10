import { useState } from 'react'
import { todayParis } from '../../utils/trainingProgress.js'

const blankExercise = () => ({ name: '', sets: 3, repetitions: 10, weightKg: 0 })

export function NumberField({ label, onChange, ...props }) {
  return <label>{label}<input type="number" required {...props} onChange={e => onChange(e.target.value)} /></label>
}

export default function ProgramForm({ members, initialMember, busy, onSave, onCancel }) {
  const [draft, setDraft] = useState({ memberId: String(initialMember || members[0].id), title: '', scheduledDate: todayParis(), notes: '', exercises: [blankExercise()] })
  function updateExercise(index, key, value) {
    setDraft(d => ({ ...d, exercises: d.exercises.map((ex, i) => i === index ? { ...ex, [key]: value } : ex) }))
  }
  async function submit(event) {
    event.preventDefault()
    const saved = await onSave({ ...draft, memberId: Number(draft.memberId), exercises: draft.exercises.map(e => ({ ...e,
      sets: Number(e.sets), repetitions: Number(e.repetitions), weightKg: Number(e.weightKg) })) })
    if (saved) setDraft(d => ({ ...d, title: '', notes: '', exercises: [blankExercise()] }))
  }
  return <form className="coaching-card coach-program-form" onSubmit={submit}><h2>Créer un programme personnalisé</h2>
    <fieldset disabled={busy}><legend className="coaching-sr-only">Nouveau programme</legend>
      <p className="coach-form-step">01 · Adhérent et informations générales</p><div className="coaching-fields">
        <label>Adhérent<select required value={draft.memberId} onChange={e => setDraft({ ...draft, memberId: e.target.value })}>{members.map(m => <option key={m.id} value={m.id}>{m.displayName}</option>)}</select></label>
        <label>Titre du programme<input required maxLength={120} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Ex. Renforcement du haut du corps" /></label>
        <label>Date d’entraînement<input required type="date" value={draft.scheduledDate} onChange={e => setDraft({ ...draft, scheduledDate: e.target.value })} /></label>
      </div>
      <p className="coach-form-step">02 · Accompagnement</p><label>Consignes du coach<textarea maxLength={1000} value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} placeholder="Échauffement, temps de repos, conseils…" /></label>
      <p className="coach-form-step">03 · Exercices et objectifs</p>{draft.exercises.map((ex, i) => <div key={i} className="coaching-exercise-draft">
        <div className="coaching-fields"><label>Exercice {i + 1}<input required maxLength={120} value={ex.name} onChange={e => updateExercise(i, 'name', e.target.value)} placeholder="Ex. Squat" /></label>
          <NumberField label="Séries" min={1} max={30} value={ex.sets} onChange={v => updateExercise(i, 'sets', v)} />
          <NumberField label="Répétitions" min={1} max={200} value={ex.repetitions} onChange={v => updateExercise(i, 'repetitions', v)} />
          <NumberField label="Charge prévue (kg)" min={0} max={1000} step="0.01" value={ex.weightKg} onChange={v => updateExercise(i, 'weightKg', v)} />
        </div>
        {draft.exercises.length > 1 && <button className="button-outline" type="button" onClick={() => setDraft(d => ({ ...d, exercises: d.exercises.filter((_, j) => j !== i) }))}>Retirer l’exercice {i + 1}</button>}
      </div>)}
      <p className="coach-form-recap" role="status">{draft.exercises.length} exercice(s) · {draft.exercises.reduce((total, ex) => total + Number(ex.sets || 0), 0)} séries prévues · Adhérent : {members.find(m => String(m.id) === draft.memberId)?.displayName}</p><div className="coaching-actions"><button className="button-outline" type="button" disabled={draft.exercises.length >= 30} onClick={() => setDraft(d => ({ ...d, exercises: [...d.exercises, blankExercise()] }))}>Ajouter un exercice</button>
        {onCancel && <button className="button-outline" type="button" onClick={onCancel}>Fermer le formulaire</button>}
        <button className="button-primary" type="submit">{busy ? 'Enregistrement…' : 'Créer le programme'}</button></div>
    </fieldset>
  </form>
}
