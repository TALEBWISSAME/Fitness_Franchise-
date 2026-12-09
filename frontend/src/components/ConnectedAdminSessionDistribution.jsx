import { useEffect, useState } from 'react'
import { getApi } from '../api.js'
import { sessionDistributionModel } from '../utils/adminSessionDistribution.js'
import AdminSessionDistribution from './AdminSessionDistribution.jsx'

export default function ConnectedAdminSessionDistribution() {
  const [retry, setRetry] = useState(0)
  const [state, setState] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    getApi('/admin/stats/activities/distribution', controller.signal)
      .then(rows => {
        const model = sessionDistributionModel(rows)
        if (!model) throw new Error('Répartition invalide')
        if (!controller.signal.aborted) setState({ retry, model })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ retry, error: 'Impossible de charger la répartition des séances.' })
      })
    return () => controller.abort()
  }, [retry])
  const current = state?.retry === retry ? state : null
  return <AdminSessionDistribution model={current?.model} loading={!current} error={current?.error}
    onRetry={() => setRetry(value => value + 1)} />
}
