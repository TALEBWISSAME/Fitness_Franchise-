import test from 'node:test'
import assert from 'node:assert/strict'
import { getApi, writeApi, uploadPhoto } from './api.js'
import { requestApi } from './api.js'

test('photo upload includes session and fresh CSRF without overriding multipart boundary', async () => {
  const original = globalThis.fetch
  const calls = []
  try {
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options })
      return { ok: true, status: 200, json: async () => url.endsWith('/auth/csrf') ? { headerName: 'X-CSRF-TOKEN', token: 'photo-test' } : { photoVersion: 1 } }
    }
    await uploadPhoto('/me/recipes/1/photo', new Blob(['fictif'], { type: 'image/png' }))
    assert.equal(calls[1].options.credentials, 'include')
    assert.equal(calls[1].options.headers['X-CSRF-TOKEN'], 'photo-test')
    assert.equal(calls[1].options.headers['Content-Type'], undefined)
    assert.ok(calls[1].options.body instanceof FormData)
    assert.equal(calls[1].options.body.get('photo').type, 'image/png')
  } finally { globalThis.fetch = original }
})

test('login and service failures return understandable messages without server details', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => ({ ok: false, status: 401 })
    await assert.rejects(requestApi('/auth/login'), /Email ou mot de passe incorrect/)
    globalThis.fetch = async () => ({ ok: false, status: 403 })
    await assert.rejects(requestApi('/auth/register'), /Actualisez la page/)
    globalThis.fetch = async () => ({ ok: false, status: 503 })
    await assert.rejects(getApi('/activities'), /momentanément indisponible/)
  } finally { globalThis.fetch = original }
})

test('conflicts distinguish duplicate registration from an unavailable equipment resource', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => ({ ok: false, status: 409 })
    await assert.rejects(requestApi('/auth/register'), /adresse email est déjà utilisée/)
    await assert.rejects(requestApi('/activities'), /n’est plus disponible/)
  } finally { globalThis.fetch = original }
})

test('registration authorization failures are not reported as expired sessions', async () => {
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window
  let expired = false
  globalThis.window = { dispatchEvent: event => { expired = event.type === 'session-expired' } }
  globalThis.fetch = async () => ({ ok: false, status: 401 })
  try {
    await assert.rejects(requestApi('/auth/register'), /Inscription refusée/)
    assert.equal(expired, false)
  } finally { globalThis.fetch = originalFetch; globalThis.window = originalWindow }
})

test('session cookie and cancellation signal accompany personal reads', async () => {
  const original = globalThis.fetch
  const controller = new AbortController()
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'http://localhost:8080/api/activities')
    assert.equal(options.credentials, 'include')
    assert.equal(options.signal, controller.signal)
    return { ok: true, status: 200, json: async () => [] }
  }
  try { assert.deepEqual(await getApi('/activities', controller.signal), []) }
  finally { globalThis.fetch = original }
})
test('equipment catalog reads use the authenticated API client', async () => {
  const original = globalThis.fetch
  const catalog = [{ id: 1, name: 'Tapis de course', type: 'TREADMILL', category: 'cardio' }]
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'http://localhost:8080/api/equipments')
    assert.equal(options.credentials, 'include')
    return { ok: true, status: 200, json: async () => catalog }
  }
  try { assert.deepEqual(await getApi('/equipments'), catalog) }
  finally { globalThis.fetch = original }
})
test('each write obtains a fresh CSRF token and login sends email form field', async () => {
  const original = globalThis.fetch
  const requests = []
  let token = 0
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options })
    if (url.endsWith('/auth/csrf')) return { ok: true, status: 200, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: `token-${++token}` }) }
    return { ok: true, status: url.endsWith('/logout') ? 204 : 200, json: async () => ({}) }
  }
  try {
    await writeApi('/auth/login', { email: 'a@example.test', password: 'test-password' }, 'POST', true)
    assert.equal(new URLSearchParams(requests[1].options.body).get('email'), 'a@example.test')
    assert.equal(requests[1].options.headers['X-CSRF-TOKEN'], 'token-1')
    assert.equal(await writeApi('/auth/logout', {}), null)
    assert.equal(requests[3].options.headers['X-CSRF-TOKEN'], 'token-2')
    assert.ok(requests.every(request => request.options.credentials === 'include'))
  } finally { globalThis.fetch = original }
})

test('password reset request sends the account email with CSRF and handles the generic response', async () => {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    if (url.endsWith('/auth/csrf')) return { ok: true, status: 200, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'reset-token' }) }
    return { ok: true, status: 202, json: async () => ({ accepted: true }) }
  }
  try {
    assert.deepEqual(await writeApi('/auth/password-reset/request', { email: 'member@example.test' }), { accepted: true })
    assert.equal(calls[1].url, 'http://localhost:8080/api/auth/password-reset/request')
    assert.equal(calls[1].options.headers['X-CSRF-TOKEN'], 'reset-token')
    assert.deepEqual(JSON.parse(calls[1].options.body), { email: 'member@example.test' })
    assert.equal(calls[1].options.credentials, 'include')
  } finally { globalThis.fetch = original }
})
test('expired private reads signal session clearing and retain HTTP status', async () => {
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window
  let expired = false
  globalThis.window = { dispatchEvent: event => { expired = event.type === 'session-expired' } }
  globalThis.fetch = async () => ({ ok: false, status: 401 })
  try { await assert.rejects(getApi('/activities'), error => error.status === 401); assert.equal(expired, true) }
  finally { globalThis.fetch = originalFetch; globalThis.window = originalWindow }
})
