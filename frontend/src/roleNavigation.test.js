import test from 'node:test'
import assert from 'node:assert/strict'
import { pageFromPath, pathFromPage, resolveRolePage, resolveSessionPage, roleDestination } from './roleNavigation.js'

const user = { id: 1 }

test('the member-management route is reserved to ADMIN', () => {
  const page = pageFromPath('/admin/members')
  assert.equal(page, 'admin-members')
  assert.equal(pathFromPage(page), '/admin/members')
  assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
  assert.equal(resolveRolePage(page, null, null, false), 'login')
  assert.equal(resolveRolePage(page, user, 'MEMBER', false), 'statistics')
  assert.equal(resolveRolePage(page, user, 'COACH', false), 'coach')
  assert.equal(resolveRolePage(page, user, 'ADMIN', false), page)
})

test('the coach-management route is reserved to ADMIN', () => {
  const page = pageFromPath('/admin/coaches')
  assert.equal(page, 'admin-coaches')
  assert.equal(pathFromPage(page), '/admin/coaches')
  assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
  assert.equal(resolveRolePage(page, null, null, false), 'login')
  assert.equal(resolveRolePage(page, user, 'MEMBER', false), 'statistics')
  assert.equal(resolveRolePage(page, user, 'COACH', false), 'coach')
  assert.equal(resolveRolePage(page, user, 'ADMIN', false), page)
})

test('the coach-assignment route is reserved to ADMIN', () => {
  const page = pageFromPath('/admin/assignments')
  assert.equal(page, 'admin-assignments')
  assert.equal(pathFromPage(page), '/admin/assignments')
  assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
  assert.equal(resolveRolePage(page, null, null, false), 'login')
  assert.equal(resolveRolePage(page, user, 'MEMBER', false), 'statistics')
  assert.equal(resolveRolePage(page, user, 'COACH', false), 'coach')
  assert.equal(resolveRolePage(page, user, 'ADMIN', false), page)
})

test('the equipment-management route is reserved to ADMIN', () => {
  const page = pageFromPath('/admin/equipment')
  assert.equal(page, 'admin-equipment')
  assert.equal(pathFromPage(page), '/admin/equipment')
  assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
  assert.equal(resolveRolePage(page, null, null, false), 'login')
  assert.equal(resolveRolePage(page, user, 'MEMBER', false), 'statistics')
  assert.equal(resolveRolePage(page, user, 'COACH', false), 'coach')
  assert.equal(resolveRolePage(page, user, 'ADMIN', false), page)
})

test('the time-simulation route is reserved to ADMIN', () => {
  const page = pageFromPath('/admin/simulation')
  assert.equal(page, 'admin-simulation')
  assert.equal(pathFromPage(page), '/admin/simulation')
  assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
  assert.equal(resolveRolePage(page, null, null, false), 'login')
  assert.equal(resolveRolePage(page, user, 'MEMBER', false), 'statistics')
  assert.equal(resolveRolePage(page, user, 'COACH', false), 'coach')
  assert.equal(resolveRolePage(page, user, 'ADMIN', false), page)
})

test('the training workspace is available only to authenticated members and coaches', () => {
  const page = pageFromPath('/training')
  assert.equal(page, 'training')
  assert.equal(pathFromPage(page), '/training')
  assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
  assert.equal(resolveRolePage(page, null, null, false), 'login')
  assert.equal(resolveRolePage(page, user, 'MEMBER', false), page)
  assert.equal(resolveRolePage(page, user, 'COACH', false), page)
  assert.equal(resolveRolePage(page, user, 'ADMIN', false), 'admin')
  assert.equal(resolveRolePage(page, user, 'UNKNOWN', false), 'login')
})

test('the health workspace is reserved to authenticated members', () => {
  const page = pageFromPath('/health')
  assert.equal(page, 'health')
  assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
  assert.equal(resolveRolePage(page, null, null, false), 'login')
  assert.equal(resolveRolePage(page, user, 'MEMBER', false), page)
  assert.equal(resolveRolePage(page, user, 'COACH', false), 'coach')
  assert.equal(resolveRolePage(page, user, 'ADMIN', false), 'admin')
})

test('confirmation resend resumes on the MEMBER profile after authentication', () => {
  const search = '?email-confirmation=resend'
  assert.equal(resolveSessionPage('profile', null, null, false, search), 'login')
  assert.equal(resolveSessionPage('login', user, 'MEMBER', false, search), 'profile')
  assert.equal(resolveSessionPage('profile', user, 'COACH', false, search), 'coach')
  assert.equal(resolveSessionPage('login', user, 'ADMIN', false, search), 'admin')
  assert.equal(resolveSessionPage('login', user, 'MEMBER', false, ''), 'statistics')
})

for (const [role, destination] of [['MEMBER', 'statistics'], ['COACH', 'coach'], ['ADMIN', 'admin']]) {
  test(`${role} reaches its destination after login and session restoration`, () => {
    assert.equal(roleDestination(role), destination)
    for (const page of ['login', 'home']) {
      assert.equal(resolveRolePage(page, user, role, false, true), destination)
    }
    assert.equal(pageFromPath(pathFromPage(destination)), destination)
  })
}

for (const [page, requiredRole] of [['coach', 'COACH'], ['admin', 'ADMIN'], ['admin-assignments', 'ADMIN'],
  ['admin-equipment', 'ADMIN'],
  ['activities', 'MEMBER'], ['statistics', 'MEMBER']]) {
  test(`/${page} waits for session restoration without exposing the page`, () => {
    assert.equal(resolveRolePage(page, null, null, true), 'session-loading')
    assert.equal(resolveRolePage(page, user, requiredRole, true), 'session-loading')
    assert.equal(resolveRolePage(page, user, requiredRole, false), page)
  })

  test(`/${page} rejects anonymous users, including after session expiration`, () => {
    assert.equal(resolveRolePage(page, null, null, false), 'login')
    assert.equal(resolveRolePage(page, null, requiredRole, false), 'login')
  })

  test(`/${page} requires its own role`, () => {
    for (const role of ['MEMBER', 'COACH', 'ADMIN']) {
      assert.equal(resolveRolePage(page, user, role, false),
        role === requiredRole ? page : roleDestination(role))
    }
    assert.equal(resolveRolePage(page, user, undefined, false), 'login')
    assert.equal(resolveRolePage(page, user, 'UNKNOWN', false), 'login')
  })
}

test('MEMBER keeps all existing pages, including deliberate navigation to the public home', () => {
  for (const page of ['home', 'equipment', 'activities', 'statistics', 'profile']) {
    assert.equal(resolveRolePage(page, user, 'MEMBER', false), page)
    assert.equal(pageFromPath(pathFromPage(page)), page)
  }
})

test('session restoration preserves an existing member feature URL', () => {
  for (const page of ['equipment', 'activities', 'statistics', 'profile']) {
    assert.equal(resolveRolePage(page, user, 'MEMBER', false, true), page)
  }
})

test('public pages remain accessible anonymously', () => {
  for (const page of ['home', 'equipment', 'login', 'register']) {
    assert.equal(resolveRolePage(page, null, null, false, true), page)
  }
})

test('direct URLs and browser history paths use the same page mapping', () => {
  assert.equal(pageFromPath('/coach'), 'coach')
  assert.equal(pageFromPath('/admin/'), 'admin')
  assert.equal(pathFromPage('coach'), '/coach')
  assert.equal(pathFromPage('admin'), '/admin')
  assert.equal(pageFromPath('/'), 'home')
  assert.equal(pageFromPath('/unknown'), 'home')
})

test('profile is shared by valid roles but requires a restored authenticated session', () => {
  assert.equal(resolveRolePage('profile', null, null, true), 'session-loading')
  assert.equal(resolveRolePage('profile', null, null, false), 'login')
  for (const role of ['MEMBER', 'COACH', 'ADMIN']) {
    assert.equal(resolveRolePage('profile', user, role, false), 'profile')
  }
  assert.equal(resolveRolePage('profile', user, 'UNKNOWN', false), 'login')
})

test('direct URLs and refresh apply every private route role restriction', () => {
  for (const role of ['MEMBER', 'COACH', 'ADMIN']) {
    for (const [path, requiredRole] of [['/activities', 'MEMBER'], ['/statistics', 'MEMBER'], ['/coach', 'COACH'],
      ['/admin', 'ADMIN'], ['/admin/coaches', 'ADMIN'], ['/admin/assignments', 'ADMIN'],
      ['/admin/equipment', 'ADMIN']]) {
      const page = pageFromPath(path)
      assert.equal(resolveRolePage(page, null, null, true, true), 'session-loading')
      assert.equal(resolveRolePage(page, user, role, false, true),
        role === requiredRole ? page : roleDestination(role))
    }
  }
  for (const role of ['MEMBER', 'COACH', 'ADMIN']) {
    assert.equal(resolveRolePage(pageFromPath('/training'), null, null, true, true), 'session-loading')
    assert.equal(resolveRolePage(pageFromPath('/training'), user, role, false, true),
      ['MEMBER', 'COACH'].includes(role) ? 'training' : roleDestination(role))
  }
})

test('expiration removes access to all private pages', () => {
  for (const page of ['activities', 'statistics', 'profile', 'training', 'coach', 'admin', 'admin-assignments', 'admin-equipment']) {
    assert.equal(resolveRolePage(page, null, null, false, true), 'login')
  }
})

test('switching account rechecks the previous page for the new role', () => {
  for (const previousPage of ['statistics', 'activities', 'coach', 'admin', 'admin-assignments', 'admin-equipment']) {
    assert.equal(resolveRolePage(previousPage, null, null, false, true), 'login')
    for (const role of ['MEMBER', 'COACH', 'ADMIN']) {
      const requiredRole = { statistics: 'MEMBER', activities: 'MEMBER', coach: 'COACH', admin: 'ADMIN',
        'admin-assignments': 'ADMIN', 'admin-equipment': 'ADMIN' }[previousPage]
      assert.equal(resolveRolePage(previousPage, { id: 2 }, role, false, true),
        role === requiredRole ? previousPage : roleDestination(role))
    }
  }
})
