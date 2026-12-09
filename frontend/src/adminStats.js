import { getApi } from './api.js'

export async function readAdminMemberCount(signal) {
  return readAdminCount('/admin/stats/members/count', signal)
}

export async function readAdminCoachCount(signal) {
  return readAdminCount('/admin/stats/coaches/count', signal)
}

export async function readAdminEquipmentCount(signal) {
  return readAdminCount('/admin/stats/equipments/count', signal)
}

export async function readAdminActivityCount(signal) {
  return readAdminCount('/admin/stats/activities/count', signal)
}

async function readAdminCount(path, signal) {
  const response = await getApi(path, signal)
  if (!Number.isSafeInteger(response?.count) || response.count < 0) {
    throw new Error('Comptage invalide.')
  }
  return response.count
}
