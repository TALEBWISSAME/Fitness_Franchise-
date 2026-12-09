import { readAdminEquipmentCount } from '../adminStats.js'
import useAdminCount from './useAdminCount.js'

export default function useAdminEquipmentCount() {
  return useAdminCount(readAdminEquipmentCount, 'Nombre de machines indisponible.')
}
