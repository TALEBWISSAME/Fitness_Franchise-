import { useEffect, useId, useRef, useState } from 'react'
import { formatHealthDescription, readHealthDescription, validateHealthDescription, INJURY_STATUSES, ALLERGY_CATEGORIES } from '../utils/healthDescription.js'

const ALLERGENS = ['Latex', 'Arachides', 'Fruits à coque', 'Lait', 'Œufs', 'Gluten', 'Soja', 'Sésame', 'Poissons', 'Crustacés', 'Pollen', 'Acariens']
const names = { ALLERGY: 'Nom de l’allergie', INJURY: 'Nom de la blessure', LIMITATION: 'Activité ou mouvement à adapter' }
const freeLabels = { ALLERGY: 'Allergie — texte libre', INJURY: 'Blessure — texte libre', LIMITATION: 'Limitation — texte libre' }

function AllergySuggestions({ value, onChange, inputRef, id, busy, invalid, describedBy, onBlur }) {
  const [open, setOpen] = useState(false)
  const [other, setOther] = useState(false)
  const [active, setActive] = useState(-1)
  const list = useRef(null)
  useEffect(() => { if (active >= 0) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])
  const choices = [...ALLERGENS.filter(name => name.toLocaleLowerCase('fr').includes(value.trim().toLocaleLowerCase('fr'))), 'Autre']
  function choose(choice) {
    if (choice === 'Autre') setOther(true)
    else onChange(choice)
    setOpen(false); setActive(-1)
    inputRef.current?.focus()
  }
  return <div className="health-autocomplete" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); onBlur() }
  }}>
    <label className="profile-field" htmlFor={id}>{names.ALLERGY} <span className="health-required">(obligatoire)</span></label>
    <div className="profile-input-wrap"><input id={id} ref={inputRef} role="combobox" autoComplete="off"
      aria-autocomplete="list" aria-expanded={open && !other} aria-controls={`${id}-suggestions`}
      aria-activedescendant={open && !other && active >= 0 ? `${id}-option-${active}` : undefined}
      aria-invalid={invalid} aria-describedby={describedBy} required maxLength={300} disabled={busy} value={value}
      onFocus={() => { if (!other) setOpen(true) }}
      onChange={event => { onChange(event.target.value); setActive(-1); if (!other) setOpen(true) }}
      onKeyDown={event => {
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !other) {
          event.preventDefault(); setOpen(true)
          setActive(previous => event.key === 'ArrowDown' ? (previous + 1) % choices.length : (previous <= 0 ? choices.length - 1 : previous - 1))
        } else if (event.key === 'Enter' && open && active >= 0 && !other) {
          event.preventDefault(); choose(choices[active])
        } else if (event.key === 'Escape') { event.preventDefault(); setOpen(false); setActive(-1) }
      }} /></div>
    <ul ref={list} id={`${id}-suggestions`} role="listbox" aria-label="Suggestions d’allergies" className="health-suggestions" hidden={!open || other}>
      {choices.map((choice, index) => <li key={choice} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(choice)}>
        {choice === 'Autre' ? 'Autre — saisir librement' : choice}
      </li>)}
    </ul>
    {other && <p className="health-hint">Autre : saisissez librement le nom de l’allergie. <button type="button"
      className="health-text-button" disabled={busy} onClick={() => { setOther(false); setOpen(true); inputRef.current?.focus() }}>Rechercher une suggestion</button></p>}
  </div>
}

export default function HealthItemForm({ item, category, onSave, onCancel, busy, feedback }) {
  const [fields, setFields] = useState(() => readHealthDescription(category.key, item?.description))
  const [errors, setErrors] = useState({})
  const input = useRef(null)
  const form = useRef(null)
  const id = useId()
  const scope = item ? `${category.key}:${item.id}` : category.key
  const description = formatHealthDescription(category.key, fields)
  const lengthError = description.length > 300 ? validateHealthDescription(category.key, fields).length : ''
  const requestError = feedback?.scope === scope && feedback.error ? feedback.text : ''
  useEffect(() => { input.current?.focus() }, [fields.free])
  function change(key, value) {
    setFields(previous => ({ ...previous, [key]: value }))
    setErrors(previous => ({ ...previous, [key]: undefined }))
  }
  function blur(key) {
    const next = validateHealthDescription(category.key, fields)
    setErrors(previous => ({ ...previous, [key]: next[key] }))
  }
  function describedBy(key) {
    return [`${id}-count`, errors[key] ? `${id}-${key}-error` : '', requestError ? `${id}-request-error` : ''].filter(Boolean).join(' ')
  }
  function textField(key, label, required = false, type = 'text') {
    return <div className="profile-field" data-field={key} key={key}>
      <label htmlFor={`${id}-${key}`}>{label}{required && <span className="health-required"> (obligatoire)</span>}</label>
      <div className="profile-input-wrap"><input id={`${id}-${key}`} ref={key === 'name' ? input : undefined}
        type={type} value={fields[key]} maxLength={300} required={required} disabled={busy}
        aria-invalid={Boolean(errors[key])} aria-describedby={describedBy(key)}
        onChange={event => change(key, event.target.value)} onBlur={() => blur(key)} /></div>
      {errors[key] && <p id={`${id}-${key}-error`} className="profile-field-error" role="alert">{errors[key]}</p>}
    </div>
  }
  return <form ref={form} className="health-item-form" noValidate
    onMouseDown={event => {
      // Keep autocomplete/validation layout stable until the clicked action runs.
      if (event.target.closest('button')) event.preventDefault()
    }} onSubmit={event => {
    event.preventDefault()
    const next = validateHealthDescription(category.key, fields)
    setErrors(next)
    if (Object.keys(next).length) {
      const invalid = form.current.querySelector(next.description ? 'textarea' : next.date ? 'input[type="date"]' : 'input')
      invalid?.focus()
      return
    }
    onSave({ category: category.key, description })
  }}>
    <header className="health-form-heading"><h4 className="health-form-title">{item ? `Modifier : ${category.title}` : category.add}</h4><span className="health-required">{fields.free ? 'Texte existant conservé' : 'Informations facultatives, sauf le nom'}</span></header>
    {fields.free ? <div className="profile-field">
      <p className="health-hint">Édition libre : le texte existant est conservé sans répartition automatique entre les champs.</p>
      <label htmlFor={`${id}-description`}>{freeLabels[category.key]} <span className="health-required">(obligatoire)</span></label>
      <textarea id={`${id}-description`} ref={input} required maxLength={300} rows={3} value={fields.description} disabled={busy}
        aria-invalid={Boolean(errors.description)} aria-describedby={describedBy('description')}
        onChange={event => change('description', event.target.value)} onBlur={() => blur('description')} />
      {errors.description && <p id={`${id}-description-error`} className="profile-field-error" role="alert">{errors.description}</p>}
    </div> : <div className="health-item-fields">
      {category.key === 'ALLERGY' ? <div className="profile-field" data-field="name">
        <AllergySuggestions id={`${id}-name`} inputRef={input} value={fields.name} onChange={value => change('name', value)}
          busy={busy} invalid={Boolean(errors.name)} describedBy={describedBy('name')} onBlur={() => blur('name')} />
        {errors.name && <p id={`${id}-name-error`} className="profile-field-error" role="alert">{errors.name}</p>}
      </div> : textField('name', names[category.key], true)}
      {category.key === 'INJURY' ? <>
        {textField('zone', 'Zone du corps (facultatif)')}
        <div className="profile-field"><label htmlFor={`${id}-status`}>Statut (facultatif)</label>
          <div className="profile-input-wrap"><select id={`${id}-status`} value={fields.status} disabled={busy}
            aria-describedby={`${id}-count`} onChange={event => change('status', event.target.value)}>
            <option value="">Non renseigné</option>{INJURY_STATUSES.map(status => <option key={status}>{status}</option>)}
          </select></div>
        </div>
        {textField('date', 'Date de la blessure (facultatif)', false, 'date')}
        {textField('note', 'Note (facultatif)')}
      </> : <>
        {textField('detail', category.key === 'LIMITATION' ? 'Adaptation souhaitée (facultatif)' : 'Précision (facultatif)')}
        {category.key === 'ALLERGY' && <div className="profile-field">
          <label htmlFor={`${id}-allergy-category`}>Catégorie (facultatif)</label>
          <div className="profile-input-wrap"><select id={`${id}-allergy-category`} value={fields.allergyCategory} disabled={busy}
            aria-describedby={`${id}-count`} onChange={event => change('allergyCategory', event.target.value)}>
            <option value="">Non renseignée</option>{ALLERGY_CATEGORIES.map(value => <option key={value}>{value}</option>)}
          </select></div>
        </div>}
      </>}
    </div>}
    <p id={`${id}-count`} className={`health-hint health-description-count${lengthError ? ' health-validation-error' : ''}`}
      role={lengthError ? 'alert' : undefined}>{lengthError || `${description.length}/300 caractères enregistrés, libellés compris.`}</p>
    {requestError && <p id={`${id}-request-error`} className="profile-message profile-message-error health-feedback" role="alert">{requestError}</p>}
    <div className="health-actions">
      <button className="profile-save-button" disabled={busy}>{busy ? 'Enregistrement…' : item ? 'Enregistrer' : category.add}</button>
      <button className="profile-cancel-button" type="button" disabled={busy} onClick={onCancel}>Annuler</button>
      {!fields.free && item && <button className="health-text-button" type="button" disabled={busy} onClick={() => {
        setFields(previous => ({ ...previous, free: true, description })); setErrors({})
      }}>Modifier en texte libre</button>}
    </div>
  </form>
}
