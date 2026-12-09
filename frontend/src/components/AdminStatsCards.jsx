const METRICS = [
  ['Adhérents', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 3a4 4 0 0 1 0 8m7 10v-2a4 4 0 0 0-3-3.87M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  ['Coachs', 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M9 17l3 2 3-2'],
  ['Machines', 'M3 8v8m4-11v14M7 12h10m0-7v14m4-11v8'],
  ['Séances', 'M8 3v4m8-4v4M4 10h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2m2 10 2 2 4-4'],
]

const LOADING_COUNT = { loading: true, count: null, error: '' }

function CountValue({ state, loadingLabel }) {
  return <>
    <dd className="statistics-value" aria-busy={state.loading}
      aria-label={state.loading ? loadingLabel : state.error ? 'Donnée indisponible' : undefined}>
      {state.loading || state.error || state.count === null ? '—' : state.count.toLocaleString('fr-FR')}
    </dd>
    {state.loading && <p className="admin-member-count-message" role="status">Chargement…</p>}
    {state.error && <p className="admin-member-count-message" role="status">{state.error}</p>}
  </>
}

export default function AdminStatsCards({ memberCount = LOADING_COUNT, coachCount = LOADING_COUNT,
  equipmentCount = LOADING_COUNT, activityCount = LOADING_COUNT }) {
  return <dl className="statistics-cards admin-statistics-cards" aria-label="Statistiques administrateur">
    {METRICS.map(([label, iconPath]) => <div className="card statistics-card admin-statistic" key={label}>
      <span className="admin-statistic-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d={iconPath} /></svg>
      </span>
      <svg className="admin-statistic-watermark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true" focusable="false"><path d={iconPath} /></svg>
      <div className="admin-statistic-content">
        <dt title={label === 'Séances' ? 'Total des activités enregistrées, y compris les anciennes activités sans propriétaire.' : undefined}>{label}</dt>
        {label === 'Adhérents' ? <CountValue state={memberCount} loadingLabel="Chargement des adhérents" />
          : label === 'Coachs' ? <CountValue state={coachCount} loadingLabel="Chargement des coachs" />
            : label === 'Machines' ? <CountValue state={equipmentCount} loadingLabel="Chargement des machines" />
              : <CountValue state={activityCount} loadingLabel="Chargement des séances" />}
      </div>
    </div>)}
  </dl>
}
