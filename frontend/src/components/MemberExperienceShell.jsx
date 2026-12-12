import { useState } from 'react'
import { useAuth } from '../authContext.js'
import BrandMark from './BrandMark.jsx'

const NAV_ITEMS = [
  ['home', 'Accueil', 'M3 10 12 3l9 7M5 9v12h5v-7h4v7h5V9'],
  ['profile', 'Mon profil', 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  ['activities', 'Mes séances', 'M4 12h4l2-6 4 12 2-6h4'],
  ['statistics', 'Mes statistiques', 'M4 19h16M6 16v-5m6 5V6m6 10V9'],
  ['equipment', 'Catalogue', 'M4 7h16M4 12h16M4 17h16'],
  ['training', 'Programmes et coaching', 'M4 5h16v16H4zM8 3v4M16 3v4M4 11h16'],
  ['nutrition', 'Ma nutrition', 'M5 3v7m3-7v7M3 6h7m-4 4v11M18 3v18m0-18c-4 3-4 9 0 9'],
]

function NavigationIcon({ path }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

export default function MemberExperienceShell({ activePage, onNavigate, children,
  navItems = NAV_ITEMS, navigationLabel = 'Navigation espace adhérent', navigationId = 'member-navigation' }) {
  const { user, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function signOut() {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError('')
    try {
      await logout()
      onNavigate('login')
    } catch {
      setLogoutError('Déconnexion impossible. Réessayez.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="statistics-experience member-experience">
      <header className="statistics-sidebar">
        <button className="statistics-brand" type="button" onClick={() => onNavigate('home')}
          aria-label="Fitness Franchise — Accueil">
          <BrandMark />
        </button>
        <nav className="statistics-side-nav" id={navigationId} aria-label={navigationLabel}>
          {navItems.map(([page, label, icon, preparation = false]) => (
            <button key={page} className="statistics-nav-link" type="button"
              aria-current={page === activePage ? 'page' : undefined}
              aria-label={label} aria-disabled={preparation || undefined}
              title={preparation ? `${label} — En préparation` : label}
              onClick={preparation ? undefined : () => onNavigate(page)}>
              <NavigationIcon path={icon} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="statistics-sidebar-bottom">
          {logoutError && <p className="statistics-logout-error" role="alert">{logoutError}</p>}
          {user && <button className="statistics-logout" type="button" aria-label={loggingOut ? 'Déconnexion en cours' : 'Se déconnecter'}
            onClick={signOut} disabled={loggingOut}>
            <NavigationIcon path="M10 17l5-5-5-5m5 5H3m9-9h8v18h-8" />
            <span>{loggingOut ? 'Déconnexion…' : 'Se déconnecter'}</span>
          </button>}
        </div>
        <div className="statistics-topbar-account">
          <span className="statistics-topbar-avatar" aria-hidden="true">
            {(user?.displayName || user?.email || 'A').trim().charAt(0).toUpperCase()}
          </span>
          <span>{user?.displayName || 'Invité'}</span>
        </div>
      </header>
      <div className="statistics-main">{children}</div>
    </div>
  )
}
