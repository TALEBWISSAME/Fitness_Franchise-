import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../authContext.js'
import AdminIcon from './AdminIcon.jsx'

const EXIT_ICON = 'M9 5H5v14h4m5-14h5v14h-5M9 12h12m-4-4 4 4-4 4'

export default function AdminShell({ navItems, onNavigate, children, currentPage = 'admin' }) {
  const { user, logout } = useAuth()
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches)
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState('')
  const menuButton = useRef(null)
  const sidebar = useRef(null)

  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)')
    const sync = event => { setMobile(event.matches); setMenuOpen(false); if (event.matches) setCollapsed(false) }
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (mobile && menuOpen) sidebar.current?.querySelector('button')?.focus()
  }, [mobile, menuOpen])

  function closeMenu() { setMenuOpen(false); menuButton.current?.focus() }

  function handleSidebarKey(event) {
    if (!mobile || !menuOpen) return
    if (event.key === 'Escape') { event.preventDefault(); closeMenu() }
    if (event.key === 'Tab') {
      const buttons = [...event.currentTarget.querySelectorAll('button:not(:disabled):not([aria-disabled="true"])')]
      const first = buttons[0]; const last = buttons.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
  }

  async function signOut() {
    if (loggingOut) return
    setLoggingOut(true); setError('')
    try { await logout(); onNavigate('login') }
    catch { setError('Déconnexion impossible. Réessayez.') }
    finally { setLoggingOut(false) }
  }

  return <div className="admin-shell" data-collapsed={collapsed} data-mobile-open={menuOpen}>
    {mobile && menuOpen && <button type="button" className="admin-menu-backdrop" aria-label="Fermer le menu" onClick={closeMenu} />}
    <aside className="admin-sidebar" id="admin-navigation" aria-label="Navigation espace ADMIN"
      ref={sidebar} inert={mobile && !menuOpen} onKeyDown={handleSidebarKey}>
      <button type="button" className="admin-logo" aria-label="Fitness Franchise — Vue globale" onClick={() => { onNavigate('admin'); if (mobile) closeMenu() }}>
        <img src="/brand/fitness-franchise-logo-transparent.png" alt="Fitness Franchise" width="172" height="114" />
      </button>
      <p className="admin-sidebar-label">Espace ADMIN</p>
      <nav aria-label="Navigation administrateur">
        {navItems.map(([page, label, icon, preparation = false]) => <button key={page} type="button"
          className="admin-nav-item" aria-current={page === currentPage ? 'page' : undefined}
          aria-label={label} aria-disabled={preparation || undefined} title={preparation ? `${label} — En préparation` : label}
          onClick={preparation ? undefined : () => { onNavigate(page); if (mobile) closeMenu() }}>
          <AdminIcon path={icon} /><span>{label}</span>
        </button>)}
      </nav>
      <div className="admin-sidebar-photo" aria-hidden="true" />
      <div className="admin-sidebar-bottom">
        {error && <p className="admin-logout-error" role="alert">{error}</p>}
        <button className="admin-signout" type="button" disabled={loggingOut} onClick={signOut} title="Se déconnecter">
          <AdminIcon path={EXIT_ICON} /><span>{loggingOut ? 'Déconnexion…' : 'Se déconnecter'}</span>
        </button>
      </div>
    </aside>
    <div className="admin-workspace" inert={mobile && menuOpen}>
      <header className={`admin-header${['admin-members', 'admin-coaches', 'admin-assignments', 'admin-equipment'].includes(currentPage) ? ' admin-members-header' : ''}`}>
        <button ref={menuButton} type="button" className="admin-menu-button" aria-controls="admin-navigation"
          aria-expanded={mobile ? menuOpen : !collapsed} aria-label="Afficher ou masquer la navigation"
          onClick={() => mobile ? setMenuOpen(value => !value) : setCollapsed(value => !value)}>
          <AdminIcon path="M4 6h16M4 12h16M4 18h16" />
        </button>
        {['admin-members', 'admin-coaches', 'admin-assignments', 'admin-equipment'].includes(currentPage) ? <div className="admin-members-heading">
          <h1 id={currentPage === 'admin-coaches' ? 'admin-coaches-title'
            : currentPage === 'admin-assignments' ? 'admin-assignments-title'
              : currentPage === 'admin-equipment' ? 'admin-equipment-title' : 'admin-members-title'}>
            {currentPage === 'admin-assignments' ? <>Attribution des <span>coachs</span></>
              : currentPage === 'admin-equipment' ? <>Gestion des <span>machines</span></>
                : <>Gestion des <span>{currentPage === 'admin-coaches' ? 'coachs' : 'adhérents'}</span></>}</h1>
          <p>{currentPage === 'admin-assignments' ? 'Associer un coach à un adhérent et gérer les attributions'
            : currentPage === 'admin-equipment' ? 'Consulter, ajouter, modifier et gérer les machines de sport'
              : `Consulter, modifier et gérer les comptes des ${currentPage === 'admin-coaches' ? 'coachs' : 'adhérents'}`}</p>
        </div> : <div className="admin-search" title="Recherche en préparation">
          <AdminIcon path="m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0" />
          <input type="search" disabled aria-label="Recherche — en préparation" placeholder="Rechercher un adhérent, un coach, une machine…" />
          <span>À venir</span>
        </div>}
        <div className="admin-header-actions">
          <button className="admin-notifications" type="button" disabled aria-label="Notifications — en préparation" title="Notifications en préparation">
            <AdminIcon path="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
          </button>
          <details className="admin-user-menu">
            <summary><span className="admin-avatar">{(user?.displayName || 'Admin').trim().charAt(0).toUpperCase()}</span>
              <span className="admin-user-name">{user?.displayName || 'Administrateur'}</span>
              <AdminIcon path="m8 10 4 4 4-4" />
            </summary>
            <div className="admin-user-dropdown"><span>Compte administrateur</span>
              <button type="button" disabled={loggingOut} onClick={signOut}><AdminIcon path={EXIT_ICON} />Se déconnecter</button>
            </div>
          </details>
        </div>
      </header>
      <div className="admin-content">{children}</div>
    </div>
  </div>
}
