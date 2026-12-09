import test from 'node:test'
import assert from 'node:assert/strict'
import { readAdminMemberCount, readAdminCoachCount } from './adminStats.js'

for (const count of [0, 42]) {
  test(`member count returns the real API value ${count}`, async () => {
    const original = globalThis.fetch
    const controller = new AbortController()
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'http://localhost:8080/api/admin/stats/members/count')
      assert.equal(options.credentials, 'include')
      assert.equal(options.signal, controller.signal)
      return { ok: true, status: 200, json: async () => ({ count }) }
    }
    try { assert.equal(await readAdminMemberCount(controller.signal), count) }
    finally { globalThis.fetch = original }
  })
}

test('invalid responses never become a false zero', async () => {
  const original = globalThis.fetch
  try {
    for (const body of [null, {}, { count: null }, { count: -1 }, { count: '12' }, { count: 1.5 }]) {
      globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => body })
      await assert.rejects(readAdminMemberCount(), /invalide/)
    }
  } finally { globalThis.fetch = original }
})

test('server and network failures propagate instead of returning zero', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => ({ ok: false, status: 503 })
    await assert.rejects(readAdminMemberCount(), error => error.status === 503)
    globalThis.fetch = async () => { throw new TypeError('Network unavailable') }
    await assert.rejects(readAdminMemberCount(), /Network unavailable/)
  } finally { globalThis.fetch = original }
})

test('cancelled count request does not return a value', async () => {
  const original = globalThis.fetch
  const controller = new AbortController()
  controller.abort()
  globalThis.fetch = async (_, { signal }) => { signal.throwIfAborted() }
  try { await assert.rejects(readAdminMemberCount(controller.signal), error => error.name === 'AbortError') }
  finally { globalThis.fetch = original }
})

for (const count of [0, 7]) {
  test(`coach count returns the real API value ${count} with session credentials`, async () => {
    const original = globalThis.fetch
    const controller = new AbortController()
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'http://localhost:8080/api/admin/stats/coaches/count')
      assert.equal(options.credentials, 'include')
      assert.equal(options.signal, controller.signal)
      return { ok: true, status: 200, json: async () => ({ count }) }
    }
    try { assert.equal(await readAdminCoachCount(controller.signal), count) }
    finally { globalThis.fetch = original }
  })
}

test('invalid coach counts never become a false zero', async () => {
  const original = globalThis.fetch
  try {
    for (const body of [null, {}, { count: null }, { count: -1 }, { count: '7' }, { count: 1.5 }]) {
      globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => body })
      await assert.rejects(readAdminCoachCount(), /invalide/)
    }
  } finally { globalThis.fetch = original }
})

test('coach API forbidden, missing endpoint and service failures remain errors', async () => {
  const original = globalThis.fetch
  try {
    for (const status of [403, 404, 503]) {
      globalThis.fetch = async () => ({ ok: false, status })
      await assert.rejects(readAdminCoachCount(), error => error.status === status)
    }
    globalThis.fetch = async () => { throw new TypeError('Network unavailable') }
    await assert.rejects(readAdminCoachCount(), /Network unavailable/)
  } finally { globalThis.fetch = original }
})

test('coach request can be cancelled when leaving the ADMIN page', async () => {
  const original = globalThis.fetch
  const controller = new AbortController()
  controller.abort()
  globalThis.fetch = async (_, { signal }) => { signal.throwIfAborted() }
  try { await assert.rejects(readAdminCoachCount(controller.signal), error => error.name === 'AbortError') }
  finally { globalThis.fetch = original }
})
