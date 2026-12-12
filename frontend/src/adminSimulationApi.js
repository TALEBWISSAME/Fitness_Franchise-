import { getApi, writeApi } from './api.js'

const root = '/admin/simulation'
export const getSimulation = () => getApi(root)
export const configureSimulation = body => writeApi(`${root}/configuration`, body, 'PUT')
export async function startSimulation(replaceCompleted = false) {
  try { return await writeApi(`${root}/start`, { replaceCompleted }) }
  catch (error) {
    if (replaceCompleted && error?.status === 409) {
      error.message = 'Le backend ne reconnaît pas encore la relance confirmée. Redémarrez-le une fois pour charger cette mise à jour.'
    } else if (replaceCompleted && error?.status === 500) {
      error.message = 'Erreur HTTP 500 pendant le nettoyage. PostgreSQL refuse probablement les droits DELETE requis. Un administrateur de la base doit appliquer add_simulator_cleanup_permissions.sql, puis réessayez.'
    } else if (replaceCompleted && error?.status >= 500) {
      error.message = `Erreur HTTP ${error.status} pendant la relance. Vérifiez que le backend est disponible et consultez son journal.`
    }
    throw error
  }
}
export const pauseSimulation = () => writeApi(`${root}/pause`, {})
export const resumeSimulation = () => writeApi(`${root}/resume`, {})
export const stopSimulation = () => writeApi(`${root}/stop`, {})
export const advanceSimulation = days => writeApi(`${root}/advance`, { days })
export async function resetSimulation(confirmation) {
  try { return await writeApi(`${root}/reset`, { confirmation }) }
  catch (error) {
    if (error?.status === 500) {
      error.message = 'Erreur HTTP 500 pendant le nettoyage. PostgreSQL refuse probablement les droits DELETE requis. Un administrateur de la base doit appliquer add_simulator_cleanup_permissions.sql, puis réessayez.'
    } else if (error?.status >= 500) {
      error.message = `Erreur HTTP ${error.status} pendant la réinitialisation. Vérifiez que le backend est disponible et consultez son journal.`
    }
    throw error
  }
}
