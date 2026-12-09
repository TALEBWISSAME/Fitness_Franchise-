import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createAdminEquipment, readAdminEquipment, setAdminEquipmentStatus, updateAdminEquipment,
} from './adminEquipmentApi.js'

test('equipment list uses the authenticated API and supports cancellation', async () => {
  const original = globalThis.fetch
  const calls = []
  const controller = new AbortController()
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return { ok: true, status: 200, json: async () => ({}) }
  }
  try {
    await readAdminEquipment({ search: 'Tapis', status: 'AVAILABLE', category: 'cardio', page: 1 }, controller.signal)
    assert.equal(calls[0].url,
      'http://localhost:8080/api/admin/equipments?search=Tapis&status=AVAILABLE&category=cardio&page=1')
    assert.equal(calls[0].options.credentials, 'include')
    assert.equal(calls[0].options.signal, controller.signal)
  } finally { globalThis.fetch = original }
})

test('equipment writes obtain fresh CSRF tokens and persist create, edit and status changes', async () => {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return url.endsWith('/auth/csrf')
      ? { ok: true, status: 200, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'csrf-test' }) }
      : { ok: true, status: 204, json: async () => null }
  }
  const machine = { name: 'Tapis de course', type: 'TREADMILL', category: 'cardio', status: 'AVAILABLE' }
  try {
    await createAdminEquipment(machine)
    await updateAdminEquipment(17, machine)
    await setAdminEquipmentStatus(17, 'DISABLED')
    const writes = calls.filter(call => !call.url.endsWith('/auth/csrf'))
    assert.deepEqual(writes.map(({ url, options }) => [url, options.method, options.headers['X-CSRF-TOKEN']]), [
      ['http://localhost:8080/api/admin/equipments', 'POST', 'csrf-test'],
      ['http://localhost:8080/api/admin/equipments/17', 'PUT', 'csrf-test'],
      ['http://localhost:8080/api/admin/equipments/17/status', 'PUT', 'csrf-test'],
    ])
    assert.equal(writes[0].options.body, JSON.stringify(machine))
    assert.equal(writes[2].options.body, JSON.stringify({ status: 'DISABLED' }))
  } finally { globalThis.fetch = original }
})

test('equipment list and mutation errors propagate', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => ({ ok: false, status: 403 })
    await assert.rejects(readAdminEquipment({}), error => error.status === 403)
    globalThis.fetch = async url => url.endsWith('/auth/csrf')
      ? { ok: true, status: 200, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'csrf-test' }) }
      : { ok: false, status: 409 }
    await assert.rejects(setAdminEquipmentStatus(17, 'DISABLED'), error => error.status === 409)
  } finally { globalThis.fetch = original }
})
