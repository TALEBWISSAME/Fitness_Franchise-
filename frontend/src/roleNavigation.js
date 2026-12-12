const pages = ['home', 'equipment', 'activities', 'login', 'register', 'profile', 'statistics', 'health', 'training', 'nutrition', 'wellness', 'coach', 'admin',
  'admin-members', 'admin-coaches', 'admin-assignments', 'admin-equipment', 'admin-simulation']

export function pageFromPath(path, hash = '') {
  if (path === '/') {
    if (hash === '#bien-etre') return 'wellness'
    if (hash === '#entrainement') return 'training'
    if (/^#nutrition(?:\?|$)/.test(hash)) return 'nutrition'
  }
  const page = path.replace(/^\/+|\/+$/g, '')
  if (page === 'admin/members') return 'admin-members'
  if (page === 'admin/coaches') return 'admin-coaches'
  if (page === 'admin/assignments') return 'admin-assignments'
  if (page === 'admin/equipment') return 'admin-equipment'
  if (page === 'admin/simulation') return 'admin-simulation'
  return pages.includes(page) ? page : 'home'
}

export function pathFromPage(page) {
  if (page === 'admin-members') return '/admin/members'
  if (page === 'admin-coaches') return '/admin/coaches'
  if (page === 'admin-assignments') return '/admin/assignments'
  if (page === 'admin-equipment') return '/admin/equipment'
  if (page === 'admin-simulation') return '/admin/simulation'
  return page === 'home' ? '/' : `/${page}`
}

export function roleDestination(role) {
  return { MEMBER: 'statistics', COACH: 'coach', ADMIN: 'admin' }[role] ?? 'login'
}

export function isEmailResendEntry(search) {
  return new URLSearchParams(search).get('email-confirmation') === 'resend'
}

export function resolveSessionPage(page, user, role, loading, search) {
  if (!loading && user && ['profile', 'login'].includes(page) && isEmailResendEntry(search)) {
    return role === 'MEMBER' ? 'profile' : roleDestination(role)
  }
  return resolveRolePage(page, user, role, loading, true)
}

export function resolveRolePage(page, user, role, loading, sessionChanged = false) {
  const requiredRole = { activities: 'MEMBER', statistics: 'MEMBER', health: 'MEMBER', nutrition: 'MEMBER', wellness: 'MEMBER', coach: 'COACH', admin: 'ADMIN',
    'admin-members': 'ADMIN', 'admin-coaches': 'ADMIN', 'admin-assignments': 'ADMIN',
    'admin-equipment': 'ADMIN', 'admin-simulation': 'ADMIN' }[page]
  const allowedRoles = page === 'training' ? ['MEMBER', 'COACH']
    : requiredRole ? [requiredRole] : null
  if (allowedRoles || page === 'profile') {
    if (loading) return 'session-loading'
    if (!user) return 'login'
    if (!['MEMBER', 'COACH', 'ADMIN'].includes(role)) return 'login'
    if (allowedRoles && !allowedRoles.includes(role)) return roleDestination(role)
  }
  if (!loading && user && sessionChanged && ['home', 'login', 'register'].includes(page)) {
    return roleDestination(role)
  }
  return page
}
