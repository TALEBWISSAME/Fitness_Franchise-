
import { useEffect, useState } from 'react'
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


const memberRoutes = { profile:'#profil', health:'#sante' }
function pageFromLocation() {
  const hash=window.location.hash
  if(['#badges','#profil-badges'].includes(hash))return 'profile'
  const memberPage=Object.keys(memberRoutes).find(page=>memberRoutes[page]===hash)
  if(memberPage)return memberPage
  if(hash==='#bien-etre')return 'wellness'
  if(hash==='#entrainement')return 'training'
  return /^#nutrition(?:\?|$)/.test(hash)?'nutrition':'home'
}

function App() {
  const { user, loading, error, logout } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const [currentPage, setCurrentPage] = useState(pageFromLocation)
  useEffect(()=>{
    const sync=()=>{
      const hash=window.location.hash
      if(!hash || Object.values(memberRoutes).includes(hash) || ['#bien-etre','#entrainement','#accueil','#badges','#profil-badges'].includes(hash) || /^#nutrition(?:\?|$)/.test(hash))setCurrentPage(pageFromLocation())
    }
    window.addEventListener('hashchange',sync)
    return()=>window.removeEventListener('hashchange',sync)
  },[])

  const [equipmentCategory, setEquipmentCategory] = useState('')
  const publicPage = currentPage === 'home' || currentPage === 'equipment'

  function navigate(page, category = '') {
    const targetHash=page==='badges'?'#profil-badges':memberRoutes[page]
    if(page==='badges')page='profile'
    if(targetHash)window.history.replaceState(null,'',targetHash)
    else if([...Object.values(memberRoutes),'#badges','#profil-badges'].includes(window.location.hash))window.history.replaceState(null,'',window.location.pathname+window.location.search)
    if (page === 'training') window.history.replaceState(null, '', '#entrainement')
    else if (window.location.hash === '#entrainement') window.history.replaceState(null, '', window.location.pathname + window.location.search)
    if (page === 'nutrition' && !window.location.hash.startsWith('#nutrition')) window.history.replaceState(null, '', '#nutrition')
    else if (page !== 'nutrition' && window.location.hash.startsWith('#nutrition')) window.history.replaceState(null, '', window.location.pathname + window.location.search)
    if (page === 'wellness') window.history.replaceState(null, '', '#bien-etre')
    else if (window.location.hash === '#bien-etre') window.history.replaceState(null, '', window.location.pathname + window.location.search)
    if (page === 'equipment') setEquipmentCategory(category)
    setCurrentPage(page)
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      document.getElementById('main-content')?.focus({ preventScroll: true })
    })
  }

  return (
    <div className={`app app-shell${publicPage ? ' app-home' : ''}${currentPage === 'login' ? ' app-login' : ''}${currentPage === 'register' ? ' app-register' : ''}${currentPage === 'training' ? ' app-coaching' : ''} horizontal-layout`}>
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>

      <ApplicationNavigation user={user} currentPage={currentPage} onNavigate={navigate} />
      <div className="content-layout">
        <main className="main" id="main-content" tabIndex={-1}>
          {user && !publicPage && <div className="member-toolbar"><span><span className="member-presence" />Bonjour, <strong>{user.displayName}</strong></span><div><button className="button-outline" type="button" onClick={() => navigate('statistics')}>Ma progression</button> <button className="button-outline" type="button" disabled={loggingOut} onClick={async () => {
            setLoggingOut(true)
            try { await logout(); setLogoutError(''); navigate('login') } catch { setLogoutError('Déconnexion impossible. Réessayez.') }
            finally { setLoggingOut(false) }
          }}>{loggingOut ? 'Déconnexion…' : 'Se déconnecter'}</button></div></div>}
          {logoutError && <p className="ui-error" role="alert">{logoutError}</p>}
          <div key={user?.id ?? 'anonymous'}>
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

