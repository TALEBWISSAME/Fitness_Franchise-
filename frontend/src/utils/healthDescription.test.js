import test from 'node:test'
import assert from 'node:assert/strict'
import { formatHealthDescription, readHealthDescription, validateHealthDescription } from './healthDescription.js'

test('structured fields round-trip without losing optional details or punctuation', () => {
  for (const [category, values] of [
    ['ALLERGY', { name: 'Latex', detail: 'Gants · bandes : exemple fictif', allergyCategory: 'Matériau' }],
    ['INJURY', { name: 'Entorse', zone: 'Cheville droite', status: 'En récupération', date: '2026-11-01', note: 'Note fictive' }],
    ['LIMITATION', { name: 'Sauts', detail: 'Éviter les exercices avec impacts' }],
  ]) {
    const body = formatHealthDescription(category, values)
    const parsed = readHealthDescription(category, body)
    assert.equal(parsed.free, false)
    for (const [key, value] of Object.entries(values)) assert.equal(parsed[key], value)
    assert.equal(formatHealthDescription(category, parsed), body)
  }
})

test('previous structured descriptions remain editable with new fields empty', () => {
  const injury = readHealthDescription('INJURY', 'Blessure : Entorse\nZone : Cheville droite\nStatut : En récupération')
  assert.equal(injury.free, false)
  assert.equal(injury.date, '')
  assert.equal(injury.note, '')
  const limitation = readHealthDescription('LIMITATION', 'Activité ou mouvement : Sauts\nPrécision : Sans impact')
  assert.equal(limitation.free, false)
  assert.equal(limitation.detail, 'Sans impact')
  const allergy = readHealthDescription('ALLERGY', 'Allergie : Latex\nPrécision : Gants')
  assert.equal(allergy.allergyCategory, '')
  assert.equal(allergy.free, false)
})

test('dates and unknown optional values are preserved safely in free editing', () => {
  assert.ok(validateHealthDescription('INJURY', { name: 'Fictif', date: '2026-02-30' }).date)
  assert.equal(readHealthDescription('INJURY', 'Blessure : Fictif\nDate : 2026-02-30').free, true)
  assert.equal(readHealthDescription('ALLERGY', 'Allergie : Fictif\nCatégorie : Inconnue').free, true)
  assert.deepEqual(validateHealthDescription('INJURY', { name: 'Fictif', date: '2024-02-29' }), {})
})

test('old or ambiguous descriptions stay unchanged in free editing', () => {
  for (const description of ['Latex', 'Entorse · Cheville droite · En récupération',
    'Blessure : Entorse\nStatut : inconnu', 'Allergie : Latex\nAllergie : Autre',
    'Allergie : Latex\nTexte libre', 'Allergie : Latex\n', 'Allergie : ']) {
    const parsed = readHealthDescription(description.startsWith('Blessure') ? 'INJURY' : 'ALLERGY', description)
    assert.equal(parsed.free, true)
    assert.equal(parsed.description, description)
  }
})

test('required name and 300-character total include labels and optional values', () => {
  assert.ok(validateHealthDescription('ALLERGY', { name: ' ', detail: 'Fictif' }).name)
  const exact = { name: 'x'.repeat(289) }
  assert.equal(formatHealthDescription('ALLERGY', exact).length, 300)
  assert.deepEqual(validateHealthDescription('ALLERGY', exact), {})
  assert.ok(validateHealthDescription('ALLERGY', { ...exact, detail: 'x' }).length)
  assert.ok(validateHealthDescription('INJURY', { free: true, description: ' '.repeat(5) }).description)
  assert.deepEqual(validateHealthDescription('LIMITATION', { free: true, description: 'x'.repeat(300) }), {})
})
