import test from 'node:test'
import assert from 'node:assert/strict'
import { createSessionGuard } from './sessionGuard.js'

test('focus refresh cannot supersede logout and pre-logout responses are stale', () => {
  const guard = createSessionGuard()
  const refreshing = guard.beginRefresh()
  const logout = guard.beginMutation()
  assert.equal(refreshing(), false)
  assert.equal(guard.beginRefresh(), null)
  assert.equal(logout.isCurrent(), true)
  logout.finish()
  assert.equal(guard.beginRefresh()(), true)
})

test('late restoration cannot replace a newly logged-in account', () => {
  const guard = createSessionGuard()
  const restoring = guard.begin()
  const loggingIn = guard.begin()
  assert.equal(restoring(), false)
  assert.equal(loggingIn(), true)
})

test('session expiration invalidates every pending identity response', () => {
  const guard = createSessionGuard()
  const pending = guard.begin()
  guard.invalidate()
  assert.equal(pending(), false)
})

test('late profile update cannot restore the account after logout or account change', () => {
  const guard = createSessionGuard()
  const updating = guard.begin()
  const loggingOut = guard.begin()
  const newAccount = guard.begin()
  assert.equal(updating(), false)
  assert.equal(loggingOut(), false)
  assert.equal(newAccount(), true)
})

test('out-of-order responses only apply the latest account', async () => {
  const guard = createSessionGuard()
  let resolveOld
  let identity = null
  const oldRequest = new Promise(resolve => { resolveOld = resolve })
  const oldIsCurrent = guard.begin()
  const oldResult = oldRequest.then(profile => { if (oldIsCurrent()) identity = profile })
  const newIsCurrent = guard.begin()
  if (newIsCurrent()) identity = { id: 2, role: 'MEMBER' }
  resolveOld({ id: 1, role: 'ADMIN' })
  await oldResult
  assert.deepEqual(identity, { id: 2, role: 'MEMBER' })
})
