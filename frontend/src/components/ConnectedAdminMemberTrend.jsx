import { useEffect, useState } from 'react'
import { readAdminMemberTrend } from '../adminMemberTrendApi.js'
import AdminMemberTrend from './AdminMemberTrend.jsx'

export default function ConnectedAdminMemberTrend() {
  const [period, setPeriod] = useState('30')
  const [retry, setRetry] = useState(0)
  const [state, setState] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    readAdminMemberTrend(period, controller.signal)
      .then(data => { if (!controller.signal.aborted) setState({ period, retry, data }) })
      .catch(() => {
        if (!controller.signal.aborted) setState({ period, retry, error: 'Impossible de charger l’évolution des adhérents.' })
      })
    return () => controller.abort()
  }, [period, retry])
  const current = state?.period === period && state?.retry === retry ? state : null
  return <AdminMemberTrend selectedPeriod={period} onPeriodChange={setPeriod}
    loading={!current} error={current?.error} warning={current?.data?.warning}
    onRetry={() => setRetry(value => value + 1)}
    seriesByPeriod={current?.data ? { [period]: current.data.points } : null} />
}
