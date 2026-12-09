import test from 'node:test'
import assert from 'node:assert/strict'
import { resendEmailConfirmation } from './emailConfirmation.js'

for (const [status, message] of [
  [204, 'Un nouvel e-mail de confirmation a été envoyé.'],
  [409, 'Votre adresse e-mail est déjà vérifiée.'],
  [429, 'Patientez au moins 60 secondes entre deux demandes.'],
  [503, 'Le renvoi a échoué. Réessayez dans un instant.'],
]) {
  test(`confirmation resend handles HTTP ${status} with session and CSRF`, async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async url => url.endsWith('/auth/csrf')
      ? new Response(JSON.stringify({ headerName: 'X-CSRF-TOKEN', token: 'test-token' }))
      : new Response(null, { status }))
    const outcome = await resendEmailConfirmation()
    assert.equal(outcome.message, message)
    assert.equal(Boolean(outcome.success), status === 204)
    assert.equal(Boolean(outcome.verified), status === 409)
    const [url, options] = fetch.mock.calls[1].arguments
    assert.match(url, /\/me\/email-confirmation\/resend$/)
    assert.equal(options.credentials, 'include')
    assert.equal(options.headers['X-CSRF-TOKEN'], 'test-token')
  })
}
