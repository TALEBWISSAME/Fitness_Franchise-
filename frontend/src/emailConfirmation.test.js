import test from 'node:test'
import assert from 'node:assert/strict'
import { resendEmailConfirmation } from './emailConfirmation.js'

test('unauthenticated confirmation resend sends an email address with CSRF', async t => {
  const calls = []
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    if (url.endsWith('/auth/csrf')) {
      return new Response(JSON.stringify({ headerName: 'X-CSRF-TOKEN', token: 'test-token' }))
    }
    return new Response(JSON.stringify({ accepted: true }), { status: 202 })
  })

  const outcome = await resendEmailConfirmation('member@example.test')
  assert.equal(outcome.success, true)
  assert.match(outcome.message, /Vérifiez aussi vos courriers indésirables/)
  assert.equal(fetch.mock.callCount(), 2)
  assert.equal(calls[1].url, 'http://localhost:8080/api/auth/confirm-email/resend')
  assert.equal(calls[1].options.credentials, 'include')
  assert.equal(calls[1].options.headers['X-CSRF-TOKEN'], 'test-token')
  assert.deepEqual(JSON.parse(calls[1].options.body), { email: 'member@example.test' })
})

test('confirmation resend presents generic feedback when the API fails', async t => {
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('/auth/csrf')
    ? new Response(JSON.stringify({ headerName: 'X-CSRF-TOKEN', token: 'test-token' }))
    : new Response(null, { status: 503 }))
  const outcome = await resendEmailConfirmation('member@example.test')
  assert.equal(outcome.success, undefined)
  assert.equal(outcome.message, 'Le renvoi a échoué. Réessayez dans un instant.')
})
