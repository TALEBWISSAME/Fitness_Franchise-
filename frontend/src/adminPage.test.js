import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'

test('premium ADMIN dashboard loads real statistics and preserves MEMBER navigation', async () => {
  const server = await createServer({
    configFile: false,
    plugins: [react()],
    server: { middlewareMode: true, watch: null },
    appType: 'custom',
  })
  try {
    const { default: AdminPage } = await server.ssrLoadModule('/src/pages/AdminPage.jsx')
    const { default: MemberExperienceShell } = await server.ssrLoadModule('/src/components/MemberExperienceShell.jsx')
    const { default: ProfilePage } = await server.ssrLoadModule('/src/pages/ProfilePage.jsx')
    const { AuthContext } = await server.ssrLoadModule('/src/authContext.js')
    const render = component => renderToStaticMarkup(createElement(AuthContext.Provider,
      { value: { user: { displayName: 'Compte test' }, logout: async () => {} } }, component))
    const admin = render(createElement(AdminPage, { onNavigate() {} }))
    assert.match(admin, /<h1 id="admin-title">Tableau de bord administrateur<\/h1>/)
    assert.match(admin, /aria-label="Navigation espace ADMIN"/)
    assert.match(admin, /aria-controls="admin-navigation"/)
    assert.match(admin, /aria-current="page"[^>]*aria-label="Vue globale"/)
    assert.match(admin, /aria-label="Adhérents" title="Adhérents"/)
    const members = render(createElement(AdminPage, { currentPage: 'admin-members', onNavigate() {} }))
    assert.match(members, /Gestion des <span>adhérents/)
    assert.match(members, /aria-current="page" aria-label="Adhérents"/)
    assert.match(members, /Réinitialiser/)
    assert.match(members, /Vérification e-mail/)
    const coaches = render(createElement(AdminPage, { currentPage: 'admin-coaches', onNavigate() {} }))
    assert.match(coaches, /Gestion des <span>coachs/)
    assert.match(coaches, /Nouveau coach/)
    assert.match(coaches, /aria-current="page" aria-label="Coachs"/)
    assert.match(admin, /aria-label="Coachs" title="Coachs"/)
    assert.ok(admin.includes('aria-label="Attributions" title="Attributions"'))
    assert.ok(admin.includes('aria-label="Machines" title="Machines"'))
    assert.ok(admin.includes('aria-label="Simulation" title="Simulation"'))
    assert.ok(!admin.includes('aria-label="Machines" aria-disabled="true"'))
    const assignments = render(createElement(AdminPage, {
      currentPage: 'admin-assignments', onNavigate() {},
    }))
    assert.match(assignments, /Attribution des <span>coachs/)
    assert.match(assignments, /aria-current="page" aria-label="Attributions"/)
    assert.match(assignments, /Statistiques d’attribution/)
    assert.match(assignments, /Rechercher un adhérent/)
    assert.match(assignments, /Réinitialiser/)
    assert.match(assignments, /Chargement des attributions/)
    assert.match(admin, /Bienvenue sur Fitness Franchise/)
    assert.match(admin, /class="admin-welcome"/)
    assert.match(admin, /class="admin-shell"/)
    assert.match(admin, /type="search" disabled="" aria-label="Recherche — en préparation"/)
    assert.match(admin, /disabled="" aria-label="Notifications — en préparation"/)
    assert.match(admin, /class="admin-user-menu"/)
    assert.match(admin, /Indicateurs réels/)
    assert.doesNotMatch(admin, /Ctrl \+ K|\+17%|\+0%/)
    assert.doesNotMatch(admin, /<canvas|<table|Mes statistiques|Mes séances/)
    assert.match(admin, /Se déconnecter/)
    const simulation = render(createElement(AdminPage, { currentPage: 'admin-simulation', onNavigate() {} }))
    assert.match(simulation, /Simulation temporelle/)
    assert.match(simulation, /JOURNAL CHRONOLOGIQUE/)
    assert.match(simulation, /Avancer :/)
    const cards = admin.match(/<dl[^>]*aria-label="Statistiques administrateur"[\s\S]*?<\/dl>/)?.[0]
    assert.ok(cards, 'ADMIN statistics must have an accessible group')
    assert.deepEqual([...cards.matchAll(/<dt\b[^>]*>(.*?)<\/dt>/g)].map(match => match[1]),
      ['Adhérents', 'Coachs', 'Machines', 'Séances'])
    assert.equal([...cards.matchAll(/<dd[^>]*aria-label="Donnée indisponible">—<\/dd>/g)].length, 0)
    assert.match(cards, /Chargement des adhérents/)
    assert.match(cards, /Chargement des coachs/)
    assert.match(cards, /Chargement des machines/)
    assert.match(cards, /Chargement des séances/)
    assert.match(cards, /Chargement…/)
    const { default: AdminStatsCards } = await server.ssrLoadModule('/src/components/AdminStatsCards.jsx')
    for (const count of [0, 42]) {
      const loaded = render(createElement(AdminStatsCards, { memberCount: { loading: false, count, error: '' } }))
      assert.ok(loaded.includes(`>${count}</dd>`))
      assert.equal([...loaded.matchAll(/aria-label="Donnée indisponible"/g)].length, 0)
      assert.doesNotMatch(loaded, /Chargement des adhérents/)
    }
    const failed = render(createElement(AdminStatsCards, { memberCount: {
      loading: false, count: null, error: 'Nombre d’adhérents indisponible.',
    } }))
    assert.match(failed, /Nombre d’adhérents indisponible/)
    assert.doesNotMatch(failed, />0<\/dd>/)
    for (const count of [0, 7]) {
      const loadedCoach = render(createElement(AdminStatsCards, {
        memberCount: { loading: false, count: 42, error: '' },
        coachCount: { loading: false, count, error: '' },
      }))
      assert.match(loadedCoach, /<dt>Adhérents<\/dt><dd[^>]*>42<\/dd>/)
      assert.ok(loadedCoach.includes(`<dt>Coachs</dt><dd class="statistics-value" aria-busy="false">${count}</dd>`))
      assert.doesNotMatch(loadedCoach, /Chargement des coachs/)
      assert.equal([...loadedCoach.matchAll(/aria-label="Donnée indisponible"/g)].length, 0)
    }
    const failedCoach = render(createElement(AdminStatsCards, {
      memberCount: { loading: false, count: 42, error: '' },
      coachCount: { loading: false, count: null, error: 'Nombre de coachs indisponible.' },
    }))
    assert.match(failedCoach, /Nombre de coachs indisponible/)
    assert.match(failedCoach, /<dt>Adhérents<\/dt><dd[^>]*>42<\/dd>/)
    assert.doesNotMatch(failedCoach, />0<\/dd>/)
    for (const count of [0, 35]) {
      const equipmentCards = render(createElement(AdminStatsCards, {
        memberCount: { loading: false, count: 42, error: '' },
        coachCount: { loading: false, count: 7, error: '' },
        equipmentCount: { loading: false, count, error: '' },
      }))
      assert.ok(equipmentCards.includes(`<dt>Machines</dt><dd class="statistics-value" aria-busy="false">${count}</dd>`))
      assert.match(equipmentCards, /<dt>Adhérents<\/dt><dd[^>]*>42<\/dd>/)
      assert.match(equipmentCards, /<dt>Coachs<\/dt><dd[^>]*>7<\/dd>/)
      assert.doesNotMatch(equipmentCards, /Chargement des machines/)
      assert.equal([...equipmentCards.matchAll(/aria-label="Donnée indisponible"/g)].length, 0)
    }
    const failedEquipment = render(createElement(AdminStatsCards, {
      equipmentCount: { loading: false, count: null, error: 'Nombre de machines indisponible.' },
    }))
    assert.match(failedEquipment, /Nombre de machines indisponible/)
    assert.doesNotMatch(failedEquipment, />0<\/dd>/)
    for (const count of [0, 13]) {
      const activityCards = render(createElement(AdminStatsCards, {
        memberCount: { loading: false, count: 42, error: '' },
        coachCount: { loading: false, count: 7, error: '' },
        equipmentCount: { loading: false, count: 35, error: '' },
        activityCount: { loading: false, count, error: '' },
      }))
      assert.match(activityCards, new RegExp(`<dt[^>]*>Séances</dt><dd[^>]*>${count}</dd>`))
      assert.match(activityCards, /Total des activités enregistrées/)
      assert.match(activityCards, /<dt>Adhérents<\/dt><dd[^>]*>42<\/dd>/)
      assert.match(activityCards, /<dt>Coachs<\/dt><dd[^>]*>7<\/dd>/)
      assert.match(activityCards, /<dt>Machines<\/dt><dd[^>]*>35<\/dd>/)
      assert.doesNotMatch(activityCards, /Chargement…/)
    }
    const failedActivity = render(createElement(AdminStatsCards, {
      memberCount: { loading: false, count: 42, error: '' },
      activityCount: { loading: false, count: null, error: 'Nombre de séances indisponible.' },
    }))
    assert.match(failedActivity, /Nombre de séances indisponible/)
    assert.match(failedActivity, /<dt>Adhérents<\/dt><dd[^>]*>42<\/dd>/)
    assert.doesNotMatch(failedActivity, />0<\/dd>/)
    assert.equal([...cards.matchAll(/class="admin-statistic-watermark"/g)].length, 4)
    assert.equal([...cards.matchAll(/class="admin-statistic-icon"/g)].length, 4)
    assert.doesNotMatch(cards, /\d+%|ce mois|Disponible[s]?\s*:/)
    assert.doesNotMatch(cards.replace(/<svg[\s\S]*?<\/svg>/g, ''), />\s*\d/)
    assert.ok(admin.indexOf('Évolution des adhérents') > admin.indexOf('Statistiques administrateur'))
    assert.doesNotMatch(admin, /Données indisponibles/)
    assert.match(admin, /aria-label="Période du graphique"/)
    for (const label of ['7 jours', '30 jours', '90 jours', '1 an']) {
      assert.ok(admin.includes(`>${label}</button>`))
    }
    assert.match(admin, /aria-pressed="true">30 jours/)
    assert.doesNotMatch(admin, /<polyline|admin-trend-point|role="tooltip"/)
    assert.ok(admin.indexOf('Répartition des séances') > admin.indexOf('Évolution des adhérents'))
    assert.equal([...admin.matchAll(/<p>Données indisponibles<\/p>/g)].length, 0)
    assert.match(admin, /Chargement de l’évolution des adhérents/)
    assert.match(admin, /certaines dates historiques peuvent provenir d’une migration/)
    assert.match(admin, /Chargement de la répartition des séances/)
    assert.doesNotMatch(admin, /class="admin-donut"|Séances fictives|<circle /)
    const { default: AdminSessionDistribution } = await server.ssrLoadModule('/src/components/AdminSessionDistribution.jsx')
    const { sessionDistributionModel } = await server.ssrLoadModule('/src/utils/adminSessionDistribution.js')
    const distribution = render(createElement(AdminSessionDistribution,
      { model: sessionDistributionModel([
        { category: 'Cardio', count: 6 }, { category: 'Musculation', count: 3 }, { category: 'Non classées', count: 1 },
      ]) }))
    assert.match(distribution, /class="admin-donut"/)
    assert.equal([...distribution.matchAll(/<circle /g)].length, 3)
    assert.match(distribution, /60/)
    assert.match(distribution, /Cardio : 6/)
    assert.match(distribution, /Non classées/)
    assert.doesNotMatch(distribution, /Séances fictives/)
    const noSessions = render(createElement(AdminSessionDistribution,
      { model: sessionDistributionModel([]) }))
    assert.match(noSessions, /Aucune séance enregistrée/)
    assert.doesNotMatch(noSessions, /<circle /)
    const failedDistribution = render(createElement(AdminSessionDistribution,
      { error: 'Impossible de charger la répartition des séances.', onRetry() {} }))
    assert.match(failedDistribution, /role="alert"/)
    assert.match(failedDistribution, /Réessayer/)
    assert.doesNotMatch(failedDistribution, /<circle /)

    const { default: AdminMemberTrend } = await server.ssrLoadModule('/src/components/AdminMemberTrend.jsx')
    const failedTrend = render(createElement(AdminMemberTrend, {
      error: 'Impossible de charger l’évolution des adhérents.', onRetry() {},
    }))
    assert.match(failedTrend, /role="alert"/)
    assert.match(failedTrend, /Réessayer/)
    assert.doesNotMatch(failedTrend, /<polyline/)
    for (const period of ['7', '30', '90', '365']) {
      const filtered = render(createElement(AdminMemberTrend, { selectedPeriod: period,
        seriesByPeriod: { [period]: [{ date: '2026-01-01', count: 3 }] },
      }))
      assert.match(filtered, /3 adhérents/)
      assert.match(filtered, /aria-pressed="true"/)
      assert.doesNotMatch(filtered, /Données indisponibles/)
    }
    // Test-only values: no fixture is imported or passed by the ADMIN page.
    const connected = render(createElement(AdminMemberTrend, { seriesByPeriod: {
      30: [{ date: '2026-01-01', count: 0 }, { date: '2026-01-03', count: 4 }],
    } }))
    assert.match(connected, /<polyline/)
    assert.match(connected, /<polygon fill="url\(/)
    assert.equal([...connected.matchAll(/class="admin-trend-grid"/g)].length, 5)
    assert.match(connected, /aria-label="Nombre d’adhérents"/)
    assert.match(connected, /aria-label="Dates"/)
    assert.equal([...connected.matchAll(/class="admin-trend-point"/g)].length, 2)
    assert.match(connected, /4 adhérents/)
    assert.doesNotMatch(connected, /Données indisponibles/)
    const otherPeriod = render(createElement(AdminMemberTrend, { seriesByPeriod: {
      7: [{ date: '2026-01-01', count: 4 }],
    } }))
    assert.match(otherPeriod, /Données indisponibles/)
    assert.doesNotMatch(otherPeriod, /<polyline/)

    const member = render(createElement(MemberExperienceShell,
      { activePage: 'statistics', onNavigate() {} }, 'Contenu membre'))
    assert.match(member, /aria-label="Navigation espace adhérent"/)
    assert.match(member, /id="member-navigation"/)
    const navigationOrder = ['Accueil', 'Mon profil', 'Mes séances', 'Mes statistiques', 'Catalogue', 'Programmes et coaching', 'Ma nutrition']
      .map(label => member.indexOf(`aria-label="${label}"`))
    assert.ok(navigationOrder.every((position, index) => position >= 0 && (index === 0 || position > navigationOrder[index - 1])))
    for (const label of ['Accueil', 'Mes statistiques', 'Mes séances', 'Catalogue', 'Mon profil']) {
      assert.ok(member.includes(`aria-label="${label}"`))
    }
    const profile = render(createElement(ProfilePage, { onNavigate() {}, user: null }))
    assert.match(profile, /<nav class="profile-side-nav" id="profile-sidebar" aria-label="Navigation espace adhérent">/)
    const profileNavigationOrder = ['Accueil', 'Mon profil', 'Mes séances', 'Mes statistiques', 'Catalogue', 'Historique santé, nutrition et badges', 'Programmes et coaching', 'Ma nutrition']
      .map(label => profile.indexOf(`aria-label="${label}"`))
    assert.ok(profileNavigationOrder.every((position, index) => position >= 0 && (index === 0 || position > profileNavigationOrder[index - 1])))
    assert.doesNotMatch(profile, /profile-topbar-menu/)
    assert.doesNotMatch(member, /Attributions|Vue globale/)
    assert.doesNotMatch(member, /Statistiques administrateur/)
  } finally { await server.close() }
})
