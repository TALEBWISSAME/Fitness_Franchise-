import { getApi } from './api.js'
import { memberTrendModel, MEMBER_TREND_PERIODS } from './utils/adminMemberTrend.js'

export async function readAdminMemberTrend(days, signal) {
  if (!MEMBER_TREND_PERIODS.some(([value]) => value === String(days))) throw new Error('Période invalide.')
  const response = await getApi(`/admin/stats/members/trend?days=${days}`, signal)
  const model = memberTrendModel(response?.points)
  if (!model || response.days !== Number(days) || response.points.length !== Number(days)
    || response.from !== response.points[0].date || response.to !== response.points.at(-1).date
    || typeof response.warning !== 'string' || !response.warning.trim()
    || response.points.some((point, index) => index > 0 && (
      Date.parse(point.date) - Date.parse(response.points[index - 1].date) !== 86400000
      || point.count < response.points[index - 1].count))) {
    throw new Error('Évolution des adhérents invalide.')
  }
  return response
}
