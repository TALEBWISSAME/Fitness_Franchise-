import { readAdminActivityCount } from '../adminStats.js'
import useAdminCount from './useAdminCount.js'

export default function useAdminActivityCount() {
  return useAdminCount(readAdminActivityCount, 'Nombre de séances indisponible.')
}
