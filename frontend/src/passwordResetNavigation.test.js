import test from 'node:test'
import assert from 'node:assert/strict'
import { consumePasswordResetSuccess } from './passwordResetNavigation.js'

test('consumes reset success once while preserving other login query parameters', () => {
  assert.deepEqual(consumePasswordResetSuccess('?password-reset=success&source=email'), {
    succeeded: true,
    search: '?source=email',
  })
})

test('does not show a success message for other login query parameters', () => {
  assert.deepEqual(consumePasswordResetSuccess('?email-confirmation=resend'), {
    succeeded: false,
    search: '?email-confirmation=resend',
  })
})
