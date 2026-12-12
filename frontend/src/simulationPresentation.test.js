import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { startSimulation } from './adminSimulationApi.js'
import { overviewCharts, scenarioProgress, SIMULATION_STATUS_LABELS } from './simulationPresentation.js'

test('overview charts are cumulative and reflect only recorded backend events', () => {
  const charts = overviewCharts([
    { date: '2026-03-02', type: 'MEAL_RECORDED', payload: {} },
    { date: '2026-03-01', type: 'WORKOUT_COMPLETED', payload: { equipmentUses: 1 } },
    { date: '2026-03-02', type: 'BADGE_UNLOCKED', payload: {} },
    { date: '2026-03-02', type: 'WORKOUT_COMPLETED', payload: { equipmentUses: 0 } },
  ])

  assert.deepEqual(charts.map(({ key, points }) => [key, points.map(point => point.value)]), [
    ['sessions', [1, 2]], ['meals', [0, 1]], ['badges', [0, 1]], ['equipment', [1, 1]],
  ])
  assert.deepEqual(charts[0].points.map(point => point.date), ['2026-03-01', '2026-03-02'])
  assert.deepEqual(overviewCharts([]).map(chart => chart.points), [[], [], [], []])
})

test('scenario progress handles an unstarted, partial, and completed scenario', () => {
  assert.deepEqual(scenarioProgress({ scenarioDays: 30, startDate: '', currentDate: '' }), { day: 0, duration: 30, percent: 0 })
  assert.deepEqual(scenarioProgress({ scenarioDays: 30, startDate: '2026-02-01', currentDate: '2026-02-10' }), { day: 10, duration: 30, percent: 33 })
  assert.deepEqual(scenarioProgress({ scenarioDays: 30, startDate: '2026-02-01', currentDate: '2026-03-20' }), { day: 30, duration: 30, percent: 100 })
})

test('technical simulator states have user-facing French labels', () => {
  assert.deepEqual(Object.keys(SIMULATION_STATUS_LABELS), ['IDLE', 'RUNNING', 'PAUSED', 'STOPPED', 'COMPLETE'])
  assert.equal(SIMULATION_STATUS_LABELS.RUNNING, 'En cours')
  assert.equal(SIMULATION_STATUS_LABELS.COMPLETE, 'Terminée')
})

test('completed-run confirmation is sent as a CSRF-protected replacement request', async () => {
  const originalFetch = globalThis.fetch
  const requests = []
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url, options })
    const body = String(url).endsWith('/auth/csrf')
      ? { headerName: 'X-CSRF-TOKEN', token: 'test-csrf-token' }
      : { status: 'RUNNING', scenarioDays: 30 }
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
  try {
    await startSimulation(true)
    assert.equal(requests[1].options.method, 'POST')
    assert.equal(requests[1].options.headers['X-CSRF-TOKEN'], 'test-csrf-token')
    assert.deepEqual(JSON.parse(requests[1].options.body), { replaceCompleted: true })
  } finally { globalThis.fetch = originalFetch }
})

test('database cleanup failures keep their HTTP status and explain the required grant migration', async () => {
  const originalFetch = globalThis.fetch
  const requests = []
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url, options })
    if (String(url).endsWith('/auth/csrf')) {
      return new Response(JSON.stringify({ headerName: 'X-CSRF-TOKEN', token: 'test-csrf-token' }), { status: 200 })
    }
    return new Response('', { status: 500 })
  }
  try {
    await assert.rejects(startSimulation(true), error => {
      assert.equal(error.status, 500)
      assert.match(error.message, /add_simulator_cleanup_permissions\.sql/)
      return true
    })
    assert.equal(requests[1].options.method, 'POST')
    assert.deepEqual(JSON.parse(requests[1].options.body), { replaceCompleted: true })
  } finally { globalThis.fetch = originalFetch }
})

test('admin simulation renders the four-chart overview, preserved detail filters, and progress', async () => {
  const server = await createServer({
    configFile: false,
    plugins: [react()],
    server: { middlewareMode: true, watch: null },
    appType: 'custom',
  })
  try {
    const { default: AdminSimulationPage } = await server.ssrLoadModule('/src/pages/AdminSimulationPage.jsx')
    const html = renderToStaticMarkup(createElement(AdminSimulationPage))
    assert.equal([...html.matchAll(/class="simulation-overview-card"/g)].length, 4)
    for (const label of ['Séances cumulées', 'Repas enregistrés', 'Badges débloqués', 'Utilisation des machines']) assert.ok(html.includes(label))
    assert.match(html, /aria-label="Progression temporelle"/)
    assert.match(html, /Vue globale/)
    assert.match(html, /Vue détaillée/)
    assert.match(html, /JOURNAL CHRONOLOGIQUE/)
  } finally { await server.close() }
})
