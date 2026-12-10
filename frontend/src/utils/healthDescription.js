export const INJURY_STATUSES = ['En cours', 'En récupération', 'Rétablie']
export const HEALTH_DESCRIPTION_LIMIT = 300
export const ALLERGY_CATEGORIES = ['Aliment', 'Médicament', 'Matériau', 'Autre']

const labels = {
  ALLERGY: [['name', 'Allergie'], ['detail', 'Précision'], ['allergyCategory', 'Catégorie']],
  INJURY: [['name', 'Blessure'], ['zone', 'Zone'], ['status', 'Statut'], ['date', 'Date'], ['note', 'Note']],
  LIMITATION: [['name', 'Activité ou mouvement'], ['detail', 'Précision']],
}

// Explicit labels and separate lines avoid guessing how old free text was structured.
export function formatHealthDescription(category, fields) {
  if (fields.free) return fields.description.trim()
  return labels[category].filter(([key]) => fields[key]?.trim())
    .map(([key, label]) => `${label} : ${fields[key].trim()}`).join('\n')
}

export function readHealthDescription(category, description) {
  const empty = { name: '', detail: '', zone: '', status: '', date: '', note: '', allergyCategory: '', description: '', free: false }
  if (description == null) return empty
  const fields = { ...empty }
  const lines = description.split('\n')
  const entries = labels[category]
  let previous = -1
  for (const line of lines) {
    const index = entries.findIndex(([, label]) => line.startsWith(`${label} : `))
    if (index <= previous) return { ...empty, free: true, description }
    const [key, label] = entries[index]
    fields[key] = line.slice(label.length + 3)
    previous = index
  }
  if (!fields.name || (fields.status && !INJURY_STATUSES.includes(fields.status))
      || (fields.allergyCategory && !ALLERGY_CATEGORIES.includes(fields.allergyCategory))
      || (fields.date && !validDate(fields.date))
      || formatHealthDescription(category, fields) !== description) {
    return { ...empty, free: true, description }
  }
  return fields
}

export function validateHealthDescription(category, fields) {
  const errors = {}
  if (fields.free ? !fields.description.trim() : !fields.name.trim()) {
    errors[fields.free ? 'description' : 'name'] = 'Ce champ est obligatoire.'
  }
  if (formatHealthDescription(category, fields).length > HEALTH_DESCRIPTION_LIMIT) {
    errors.length = 'Le texte enregistré ne doit pas dépasser 300 caractères, libellés compris.'
  }
  if (!fields.free && fields.date && !validDate(fields.date)) errors.date = 'Saisissez une date valide.'
  return errors
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}
