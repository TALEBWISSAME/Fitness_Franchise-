import { getApi, writeApi } from './api.js'

// Keep the complete server profile, including its role, as the session identity.
export function readSessionProfile(signal) {
  return getApi('/me', signal)
}

export async function loginSession(email, password) {
  await writeApi('/auth/login', { email, password }, 'POST', true)
  return readSessionProfile()
}

export function updateSessionProfile(profile) {
  return writeApi('/me', profile, 'PUT')
}
