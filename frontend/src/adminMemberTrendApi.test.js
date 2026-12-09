import test from 'node:test'
import assert from 'node:assert/strict'
import { readAdminMemberTrend } from './adminMemberTrendApi.js'

function responseFor(days) {
  const points = Array.from({ length: days }, (_, i) => ({
    date: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10), count: 3 + i,
  }))
  return { days, from: points[0].date, to: points.at(-1).date, points, warning: 'Dates historiques issues potentiellement d’une migration.' }
}

for (const days of [7, 30, 90, 365]) {
  test(`trend requests ${days} days with cookies and cancellation signal`, async () => {
    const original = globalThis.fetch
    const controller = new AbortController()
    const data = responseFor(days)
    globalThis.fetch = async (url, options) => {
      assert.equal(url, `http://localhost:8080/api/admin/stats/members/trend?days=${days}`)
      assert.equal(options.credentials, 'include')
      assert.equal(options.signal, controller.signal)
      return { ok: true, status: 200, json: async () => data }
    }
    try { assert.deepEqual(await readAdminMemberTrend(days, controller.signal), data) }
    finally { globalThis.fetch = original }
  })
}

test('invalid periods and malformed or nonchronological series never become a fake curve', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => { throw new Error('Should not request') }
    await assert.rejects(readAdminMemberTrend(31), /Période invalide/)
    const reversed = responseFor(7); reversed.points.reverse()
    const decreasing = responseFor(7); decreasing.points[1].count = 0
    for (const data of [null, {}, { ...responseFor(7), points: [] }, reversed, decreasing,
      { ...responseFor(7), warning: '' }, { ...responseFor(7), days: 30 }]) {
      globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => data })
      await assert.rejects(readAdminMemberTrend(7), /invalide/)
    }
  } finally { globalThis.fetch = original }
})

test('HTTP errors and cancellation propagate instead of inventing points', async () => {
  const original = globalThis.fetch
  try {
    for (const status of [403, 404, 503]) {
      globalThis.fetch = async () => ({ ok: false, status })
      await assert.rejects(readAdminMemberTrend(7), error => error.status === status)
    }
    const controller = new AbortController(); controller.abort()
    globalThis.fetch = async (_, { signal }) => signal.throwIfAborted()
    await assert.rejects(readAdminMemberTrend(7, controller.signal), error => error.name === 'AbortError')
  } finally { globalThis.fetch = original }
})
