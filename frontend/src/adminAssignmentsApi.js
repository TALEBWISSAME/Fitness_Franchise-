import { getApi, writeApi } from './api.js'

export function readAdminAssignments(query, signal) {
  return getApi(`/admin/coach-assignments?${new URLSearchParams(query)}`, signal)
}

export function assignAdminCoach(memberId, coachId) {
  return writeApi(`/admin/coach-assignments/${memberId}`, { coachId }, 'PUT')
}

export function removeAdminCoach(memberId) {
  return writeApi(`/admin/coach-assignments/${memberId}`, null, 'DELETE')
}
