import { getApi } from './api.js'

export function readCoachMembers(signal) {
  return getApi('/coach/adherents', signal)
}
