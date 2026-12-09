import test from 'node:test'
import assert from 'node:assert/strict'
import { loginSession, readSessionProfile, updateSessionProfile } from './authSession.js'

for (const role of ['MEMBER', 'COACH', 'ADMIN']) {
  const profile = { id: 1, email: 'account@example.test', displayName: 'Compte', city: null, role }

  test(`login retains the backend ${role} profile`, async () => {
    const originalFetch = globalThis.fetch
    const requests = []
    globalThis.fetch = async (url, options) => {
      requests.push({ url, options })
      const body = url.endsWith('/auth/csrf') ? { headerName: 'X-CSRF-TOKEN', token: 'test-token' }
        : url.endsWith('/auth/login') ? { status: 'AUTHENTICATED' } : profile
      return { ok: true, status: 200, json: async () => body }
    }
    try {
      assert.deepEqual(await loginSession(profile.email, 'example-password'), profile)
      assert.deepEqual(requests.map(({ url }) => new URL(url).pathname),
        ['/api/auth/csrf', '/api/auth/login', '/api/me'])
      assert.deepEqual(Object.fromEntries(new URLSearchParams(requests[1].options.body)),
        { email: profile.email, password: 'example-password' })
      assert.ok(requests.every(({ options }) => options.credentials === 'include'))
    } finally { globalThis.fetch = originalFetch }
  })

  test(`page reload restores ${role} from the session cookie`, async () => {
    const originalFetch = globalThis.fetch
    const controller = new AbortController()
    globalThis.fetch = async (url, options) => {
      assert.equal(new URL(url).pathname, '/api/me')
      assert.equal(options.credentials, 'include')
      assert.equal(options.signal, controller.signal)
      return { ok: true, status: 200, json: async () => profile }
    }
    try {
      assert.deepEqual(await readSessionProfile(controller.signal), profile)
    } finally { globalThis.fetch = originalFetch }
  })

  test(`profile update retains the server ${role} role`, async () => {
    const originalFetch = globalThis.fetch
    const updatedProfile = { ...profile, city: 'Paris' }
    globalThis.fetch = async (url, options) => {
      if (url.endsWith('/auth/csrf')) {
        return { ok: true, status: 200, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'test-token' }) }
      }
      assert.equal(new URL(url).pathname, '/api/me')
      assert.equal(options.method, 'PUT')
      assert.deepEqual(JSON.parse(options.body), { city: 'Paris' })
      return { ok: true, status: 200, json: async () => updatedProfile }
    }
    try {
      assert.deepEqual(await updateSessionProfile({ city: 'Paris' }), updatedProfile)
    } finally { globalThis.fetch = originalFetch }
  })
}

test('an expired session does not restore a cached role', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: false, status: 401 })
  try {
    await assert.rejects(readSessionProfile(), error => error.status === 401)
  } finally { globalThis.fetch = originalFetch }
})
