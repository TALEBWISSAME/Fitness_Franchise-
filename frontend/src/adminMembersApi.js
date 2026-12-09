import { getApi, writeApi } from './api.js'

export function readAdminMembers(query, signal) {
  return getApi(`/admin/members?${new URLSearchParams(query)}`, signal)
}

export function updateAdminMember(id, identity) {
  return writeApi(`/admin/members/${id}`, identity, 'PUT')
}

export function setAdminMemberBlocked(id, blocked) {
  return writeApi(`/admin/members/${id}/status`, { blocked }, 'PUT')
}
