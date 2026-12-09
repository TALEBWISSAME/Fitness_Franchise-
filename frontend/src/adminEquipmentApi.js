import { getApi, writeApi } from './api.js'

export function readAdminEquipment(query, signal) {
  return getApi(`/admin/equipments?${new URLSearchParams(query)}`, signal)
}

export function createAdminEquipment(machine) {
  return writeApi('/admin/equipments', machine)
}

export function updateAdminEquipment(id, machine) {
  return writeApi(`/admin/equipments/${id}`, machine, 'PUT')
}

export function setAdminEquipmentStatus(id, status) {
  return writeApi(`/admin/equipments/${id}/status`, { status }, 'PUT')
}
