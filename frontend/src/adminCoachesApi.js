import { getApi, writeApi } from './api.js'

export function readAdminCoaches(query, signal) {
  return getApi(`/admin/coaches?${new URLSearchParams(query)}`, signal)
}

export function createAdminCoach(coach) {
  return writeApi('/admin/coaches', coach)
}

export function updateAdminCoach(id, identity) {
  return writeApi(`/admin/coaches/${id}`, identity, 'PUT')
}

export function setAdminCoachBlocked(id, blocked) {
  return writeApi(`/admin/coaches/${id}/status`, { blocked }, 'PUT')
}
