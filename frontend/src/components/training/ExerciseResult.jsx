import { useState } from 'react'
import { dateLabel, todayParis } from '../../utils/trainingProgress.js'
import { NumberField } from './ProgramForm.jsx'

export default function ExerciseResult({ exercise: ex, coach, busy, onSave }) {
  const [result, setResult] = useState(ex.result || { completed: false, sets: ex.sets, repetitions: ex.repetitions, weightKg: ex.weightKg, performedDate: todayParis() })
  const update = (key, value) => setResult(r => ({ ...r, [key]: value }))
  return <section className="coaching-exercise"><h4>{ex.name} {ex.result?.completed && <span className="coaching-badge">Terminé</span>}</h4>
    <p>Prévu : <strong>{ex.sets} séries × {ex.repetitions} répétitions · {ex.weightKg} kg</strong></p>
    {coach ? <p>{ex.result ? `Réalisé : ${ex.result.sets} × ${ex.result.repetitions} à ${ex.result.weightKg} kg, le ${dateLabel(ex.result.performedDate)}${ex.result.completed ? '' : ' (en cours)'}.` : 'Aucun résultat enregistré.'}</p>
      : <form onSubmit={e => { e.preventDefault(); onSave({ ...result, sets: Number(result.sets), repetitions: Number(result.repetitions), weightKg: Number(result.weightKg) }) }}>
        <fieldset disabled={busy}><legend>Mon résultat</legend><div className="coaching-fields">
          <NumberField label="Séries réalisées" min={1} max={30} value={result.sets} onChange={v => update('sets', v)} />
          <NumberField label="Répétitions réalisées" min={1} max={200} value={result.repetitions} onChange={v => update('repetitions', v)} />
          <NumberField label="Poids utilisé (kg)" min={0} max={1000} step="0.01" value={result.weightKg} onChange={v => update('weightKg', v)} />
          <label>Date réalisée<input required type="date" max={todayParis()} value={result.performedDate} onChange={e => update('performedDate', e.target.value)} /></label>
        </div><label className="coaching-checkbox"><input type="checkbox" checked={result.completed} onChange={e => update('completed', e.target.checked)} />Exercice terminé</label>
          <button className="button-outline" type="submit">Enregistrer mon résultat</button></fieldset>
      </form>}
  </section>
}
