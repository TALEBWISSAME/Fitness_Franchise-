import { readAdminCoachCount } from '../adminStats.js'
import useAdminCount from './useAdminCount.js'

export default function useAdminCoachCount() {
  return useAdminCount(readAdminCoachCount, 'Nombre de coachs indisponible.')
}
