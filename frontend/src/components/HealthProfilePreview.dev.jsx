import { useId, useState } from 'react'

const fields = [
  { name: 'height', label: 'Taille (cm)', step: 1 },
  { name: 'weight', label: 'Poids (kg)', step: 0.1 },
  { name: 'injuries', label: 'Blessures', maxLength: 300 },
  { name: 'allergies', label: 'Allergies', maxLength: 300 },
  { name: 'limitations', label: 'Limitations physiques', maxLength: 300 },
]

const emptyValues = Object.fromEntries(fields.map(({ name }) => [name, '']))
const exampleValues = {
  height: '170',
  weight: '65',
  injuries: 'Ancienne entorse de la cheville',
  allergies: 'Latex',
  limitations: 'Éviter les sauts',
}

export default function HealthProfilePreview() {
  const id = useId()
  const [savedValues, setSavedValues] = useState(emptyValues)
  const [values, setValues] = useState(emptyValues)
  const [feedback, setFeedback] = useState('')

  function save(event) {
    event.preventDefault()
    const next = Object.fromEntries(fields.map(({ name }) => [name, values[name].trim()]))
    setSavedValues(next)
    setValues(next)
    setFeedback('Informations de démonstration enregistrées pour cet aperçu.')
  }

  function clear() {
    setValues(emptyValues)
    setSavedValues(emptyValues)
    setFeedback('Informations de démonstration effacées.')
  }

  return (
    <details className="profile-form profile-health-preview">
      <summary>Mes informations de santé · Démonstration</summary>
      <form onSubmit={save} autoComplete="off" aria-describedby={`${id}-notice`}>
        <p id={`${id}-notice`} className="profile-health-notice">
          Utilisez uniquement des exemples fictifs. Les données restent en mémoire et disparaissent quand vous quittez cet aperçu.
        </p>
        <div className="profile-fields">
          {fields.map(({ name, label, step, maxLength }) => (
            <div key={name} className={`profile-field${maxLength ? ' profile-field-wide' : ''}`}>
              <label htmlFor={`${id}-${name}`}>{label} <span>(facultatif)</span></label>
              <div className="profile-input-wrap">
                <input id={`${id}-${name}`} name={name} type={step ? 'number' : 'text'}
                  min={step} step={step} maxLength={maxLength} value={values[name]}
                  onChange={event => {
                    const value = event.target.value
                    setValues(previous => ({ ...previous, [name]: value }))
                    setFeedback('')
                  }} />
              </div>
            </div>
          ))}
        </div>
        <div className="profile-health-actions">
          <button className="profile-cancel-button" type="button" onClick={() => {
            setValues(exampleValues)
            setFeedback('Exemple fictif chargé dans le formulaire.')
          }}>Remplir un exemple</button>
          <button className="profile-save-button" type="submit">Enregistrer pour la démo</button>
          <button className="profile-cancel-button" type="button" onClick={() => {
            setValues(savedValues)
            setFeedback('Modifications annulées.')
          }}>Annuler</button>
          <button className="profile-cancel-button" type="button" onClick={clear}>Tout effacer</button>
        </div>
        <p className="profile-message" role="status">{feedback}</p>
      </form>
    </details>
  )
}
