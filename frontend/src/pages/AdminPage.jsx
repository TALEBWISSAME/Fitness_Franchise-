import AdminShell from '../components/AdminShell.jsx'
import AdminStatsCards from '../components/AdminStatsCards.jsx'
import ConnectedAdminMemberTrend from '../components/ConnectedAdminMemberTrend.jsx'
import ConnectedAdminSessionDistribution from '../components/ConnectedAdminSessionDistribution.jsx'
import useAdminMemberCount from '../hooks/useAdminMemberCount.js'
import useAdminCoachCount from '../hooks/useAdminCoachCount.js'
import useAdminEquipmentCount from '../hooks/useAdminEquipmentCount.js'
import useAdminActivityCount from '../hooks/useAdminActivityCount.js'
import AdminMembersPage from './AdminMembersPage.jsx'
import AdminCoachesPage from './AdminCoachesPage.jsx'
import AdminAssignmentsPage from './AdminAssignmentsPage.jsx'
import AdminEquipmentPage from './AdminEquipmentPage.jsx'
import AdminSimulationPage from './AdminSimulationPage.jsx'
import './StatisticsPage.css'
import './AdminPage.css'
import './AdminPremium.css'

const ADMIN_NAV_ITEMS = [
  ['admin', 'Vue globale', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['admin-members', 'Adhérents', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M20 8v6m-3-3h6'],
  ['admin-coaches', 'Coachs', 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  ['admin-assignments', 'Attributions', 'M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4'],
  ['admin-equipment', 'Machines', 'M3 8v8m4-11v14M7 12h10m0-7v14m4-11v8'],
  ['admin-simulation', 'Simulation', 'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0'],
]

export default function AdminPage({ onNavigate, currentPage = 'admin' }) {
  return <div className="admin-page">
    <AdminShell onNavigate={onNavigate} navItems={ADMIN_NAV_ITEMS} currentPage={currentPage}>
      {currentPage === 'admin-simulation' ? <AdminSimulationPage />
        : currentPage === 'admin-members' ? <AdminMembersPage />
        : currentPage === 'admin-coaches' ? <AdminCoachesPage />
          : currentPage === 'admin-assignments' ? <AdminAssignmentsPage />
            : currentPage === 'admin-equipment' ? <AdminEquipmentPage /> : <AdminOverview />}
    </AdminShell>
  </div>
}

function AdminOverview() {
  const memberCount = useAdminMemberCount()
  const coachCount = useAdminCoachCount()
  const equipmentCount = useAdminEquipmentCount()
  const activityCount = useAdminActivityCount()
  return <section className="admin-overview" aria-labelledby="admin-title">
        <div className="admin-welcome">
        <p className="admin-eyebrow">Espace ADMIN</p>
        <h1 id="admin-title">Tableau de bord administrateur</h1>
        <p className="admin-description">Bienvenue sur Fitness Franchise ! Voici un aperçu des statistiques de votre salle.</p>
        <span className="admin-welcome-line" aria-hidden="true" />
        </div>
        <p className="admin-real-data-label"><span aria-hidden="true" /> Indicateurs réels · Données de votre salle</p>
        <AdminStatsCards memberCount={memberCount} coachCount={coachCount} equipmentCount={equipmentCount} activityCount={activityCount} />
        <div className="admin-charts">
          <ConnectedAdminMemberTrend />
          <ConnectedAdminSessionDistribution />
        </div>
  </section>
}
