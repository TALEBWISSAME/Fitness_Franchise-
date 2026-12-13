
import { useEffect, useState } from 'react'
import { isEmailResendEntry, pageFromPath, pathFromPage, resolveRolePage, resolveSessionPage } from './roleNavigation.js'
import CoachPage from './pages/CoachPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import './App.css'
import { useAuth } from './authContext.js'
import ConnectedStatistics from './components/ConnectedStatistics.jsx'
import MemberExperienceShell from './components/MemberExperienceShell.jsx'
import ApplicationNavigation from './components/ApplicationNavigation.jsx'
import HomePage from './pages/PublicHomePage.jsx'
import ActivitiesPage from './pages/ActivitiesPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import MemberModulePage from './pages/MemberModulePage.jsx'
import NutritionPage from './pages/NutritionPage.jsx'
import TrainingPage from './pages/TrainingPage.jsx'

import EquipmentPage from './pages/EquipmentPage.jsx'
import './design-system.css'
import './pages/FitnessPremiumHome.css'
import './pages/FitnessPremiumEquipment.css'
import './pages/FitnessPremiumLogin.css'


function pageFromLocation() {
  const { pathname, hash } = window.location
  if (['#profil', '#badges', '#profil-badges'].includes(hash)) return 'profile'
  if (hash === '#sante') return 'health'
  return pageFromPath(pathname, hash)
}

function App() {
  const { user, role, loading, error, logout } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const [requestedPage, setCurrentPage] = useState(pageFromLocation)
  const [previousSession, setPreviousSession] = useState(null)
  const session = loading ? null : `${user?.id ?? 'anonymous'}:${role ?? ''}`
  if (session !== previousSession) {
    setPreviousSession(session)
    setCurrentPage(page => resolveSessionPage(page, user, role, loading, window.location.search))
  }
  const currentPage = resolveRolePage(requestedPage, user, role, loading)

  useEffect(() => {
    const onPopState = () => setCurrentPage(pageFromLocation())
    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [])

  useEffect(() => {
    if (currentPage !== 'session-loading') {
      const path = pathFromPage(currentPage)
      if (window.location.pathname !== path) {
        const resendQuery = currentPage === 'login' && isEmailResendEntry(window.location.search)
          ? '?email-confirmation=resend' : ''
        window.history.replaceState(null, '', path + resendQuery + (currentPage === 'nutrition' && window.location.hash.startsWith('#nutrition') ? window.location.hash : ''))
      }
    }
  }, [currentPage])

  const [equipmentCategory, setEquipmentCategory] = useState('')
  const publicPage = currentPage === 'home' || currentPage === 'equipment'

  function navigate(page, category = '') {
    if (page === 'badges') page = 'wellness'
    if (page === 'equipment') setEquipmentCategory(category)
    const destination = resolveRolePage(page, user, role, loading)
    if (destination !== 'session-loading' && window.location.pathname !== pathFromPage(destination)) {
      window.history.pushState(null, '', pathFromPage(destination))
    }
    setCurrentPage(page)
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      document.getElementById('main-content')?.focus({ preventScroll: true })
    })
  }

  return (
    <div className={`app app-shell${publicPage ? ' app-home' : ''}${currentPage === 'login' ? ' app-login' : ''}${currentPage === 'register' ? ' app-register' : ''}${['coach', 'training'].includes(currentPage) ? ' app-coaching' : ''} horizontal-layout`}>
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>

      <ApplicationNavigation user={user} role={role} currentPage={currentPage} onNavigate={navigate} />
      <div className="content-layout">
        <main className="main" id="main-content" tabIndex={-1}>
          {user && !publicPage && !['coach', 'training'].includes(currentPage) && <div className="member-toolbar"><span><span className="member-presence" />Bonjour, <strong>{user.displayName}</strong></span><div>{role === 'MEMBER' && <button className="button-outline" type="button" onClick={() => navigate('statistics')}>Ma progression</button>} <button className="button-outline" type="button" disabled={loggingOut} onClick={async () => {
            setLoggingOut(true)
            try { await logout(); setLogoutError(''); navigate('login') } catch { setLogoutError('Déconnexion impossible. Réessayez.') }
            finally { setLoggingOut(false) }
          }}>{loggingOut ? 'Déconnexion…' : 'Se déconnecter'}</button></div></div>}
          {logoutError && <p className="ui-error" role="alert">{logoutError}</p>}
          <div key={`${user?.id ?? 'anonymous'}:${role ?? ''}`}>
          {currentPage === 'session-loading' && <p role="status">Vérification de votre session…</p>}
          {currentPage === 'coach' && <CoachPage onNavigate={navigate} />}
          {['admin', 'admin-members', 'admin-coaches', 'admin-assignments', 'admin-equipment', 'admin-simulation'].includes(currentPage) && <AdminPage onNavigate={navigate} currentPage={currentPage} />}
          {currentPage === 'home' && <HomePage onNavigate={navigate} />}
          {currentPage === 'equipment' && <EquipmentPage onNavigate={navigate} initialCategory={equipmentCategory} />}
          {currentPage === 'activities' && <MemberExperienceShell activePage="activities" onNavigate={navigate}><ActivitiesPage /></MemberExperienceShell>}
          {currentPage === 'login' && <LoginPage onNavigate={navigate} />}
          {currentPage === 'register' && <RegisterPage onNavigate={navigate} />}
          {currentPage === 'profile' && <ProfilePage onNavigate={navigate} user={user} loading={loading} error={error} />}
          {currentPage === 'health' && <MemberModulePage kind={currentPage} onNavigate={navigate} user={user} loading={loading} error={error} />}
          {currentPage === 'nutrition' && <ProfilePage activePage="nutrition" onNavigate={navigate} user={user} loading={loading} error={error}><NutritionPage /></ProfilePage>}
          {currentPage === 'wellness' && <ProfilePage activePage="wellness" onNavigate={navigate} user={user} loading={loading} error={error} />}
          {currentPage === 'statistics' && <ConnectedStatistics onNavigate={navigate} />}
          {currentPage === 'training' && <TrainingPage onNavigate={navigate} />}
        </div></main>

        <footer className="footer">
          <span className="footer-brand">Fitness Franchise</span>
          <span className="footer-version">Version en développement</span>
        </footer>
      </div>
    </div>
  )
}

export default App

