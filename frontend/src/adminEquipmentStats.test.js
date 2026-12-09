import test from 'node:test'
import assert from 'node:assert/strict'
import { readAdminEquipmentCount } from './adminStats.js'

for (const count of [0, 35]) {
  test(`equipment API returns the exact count ${count} with session credentials`, async () => {
    const original = globalThis.fetch
    const controller = new AbortController()
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'http://localhost:8080/api/admin/stats/equipments/count')
      assert.equal(options.credentials, 'include')
      assert.equal(options.signal, controller.signal)
      return { ok: true, status: 200, json: async () => ({ count }) }
    }
    try { assert.equal(await readAdminEquipmentCount(controller.signal), count) }
    finally { globalThis.fetch = original }
  })
}

test('invalid equipment counts never become zero', async () => {
  const original = globalThis.fetch
  try {
    for (const body of [null, {}, { count: null }, { count: -1 }, { count: '35' }, { count: 1.5 }]) {
      globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => body })
      await assert.rejects(readAdminEquipmentCount(), /invalide/)
    }
  } finally { globalThis.fetch = original }
})

test('equipment HTTP and network failures remain errors', async () => {
  const original = globalThis.fetch
  try {
    for (const status of [403, 404, 503]) {
      globalThis.fetch = async () => ({ ok: false, status })
      await assert.rejects(readAdminEquipmentCount(), error => error.status === status)
    }
    globalThis.fetch = async () => { throw new TypeError('Network unavailable') }
    await assert.rejects(readAdminEquipmentCount(), /Network unavailable/)
  } finally { globalThis.fetch = original }
})

test('equipment request respects cancellation when leaving the ADMIN page', async () => {
  const original = globalThis.fetch
  const controller = new AbortController()
  controller.abort()
  globalThis.fetch = async (_, { signal }) => { signal.throwIfAborted() }
  try { await assert.rejects(readAdminEquipmentCount(controller.signal), error => error.name === 'AbortError') }
  finally { globalThis.fetch = original }
})
