import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assignAdminCoach, readAdminAssignments, removeAdminCoach,
} from './adminAssignmentsApi.js'
import { readCoachMembers } from './coachApi.js'

test('admin assignment list and coach member reads use authenticated requests', async () => {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return { ok: true, status: 200, json: async () => ({}) }
  }
  try {
    await readAdminAssignments({ search: 'Nora Test', status: 'ASSIGNED', page: 2 })
    const controller = new AbortController()
    await readCoachMembers(controller.signal)
    assert.equal(calls[0].url,
      'http://localhost:8080/api/admin/coach-assignments?search=Nora+Test&status=ASSIGNED&page=2')
    assert.equal(calls[0].options.credentials, 'include')
    assert.equal(calls[1].url, 'http://localhost:8080/api/coach/adherents')
    assert.equal(calls[1].options.credentials, 'include')
    assert.equal(calls[1].options.signal, controller.signal)
  } finally { globalThis.fetch = original }
})

test('assignment writes obtain a fresh CSRF token and use PUT or DELETE', async () => {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return url.endsWith('/auth/csrf')
      ? { ok: true, status: 200, json: async () => ({ headerName: 'X-CSRF-TOKEN', token: 'csrf-test' }) }
      : { ok: true, status: 204, json: async () => null }
  }
  try {
    await assignAdminCoach(17, 29)
    await removeAdminCoach(17)
    assert.equal(calls[0].url, 'http://localhost:8080/api/auth/csrf')
    assert.equal(calls[1].url, 'http://localhost:8080/api/admin/coach-assignments/17')
    assert.equal(calls[1].options.method, 'PUT')
    assert.equal(calls[1].options.headers['X-CSRF-TOKEN'], 'csrf-test')
    assert.equal(calls[1].options.body, JSON.stringify({ coachId: 29 }))
    assert.equal(calls[2].url, 'http://localhost:8080/api/auth/csrf')
    assert.equal(calls[3].url, 'http://localhost:8080/api/admin/coach-assignments/17')
    assert.equal(calls[3].options.method, 'DELETE')
    assert.equal(calls[3].options.headers['X-CSRF-TOKEN'], 'csrf-test')
  } finally { globalThis.fetch = original }
})
