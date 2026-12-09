import { readAdminMemberCount } from '../adminStats.js'
import useAdminCount from './useAdminCount.js'

export default function useAdminMemberCount() {
  return useAdminCount(readAdminMemberCount, 'Nombre d’adhérents indisponible.')
}
