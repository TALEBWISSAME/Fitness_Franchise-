import { useId, useState } from 'react'
import { MEMBER_TREND_PERIODS, memberTrendModel, formatMemberTrendDate } from '../utils/adminMemberTrend.js'
import './AdminMemberTrend.css'
import AdminIcon from './AdminIcon.jsx'

export default function AdminMemberTrend({ seriesByPeriod = null, selectedPeriod, onPeriodChange,
  loading = false, error = '', warning = '', onRetry }) {
  const titleId = useId()
  const tooltipId = useId()
  const gradientId = useId()
  const [localPeriod, setPeriod] = useState('30')
  const period = selectedPeriod ?? localPeriod
  const [activeDate, setActiveDate] = useState(null)
  const model = memberTrendModel(seriesByPeriod?.[period])
  const active = model?.points.find(point => point.date === activeDate)
  const labelCount = Math.min(7, model?.points.length ?? 0)
  const labelIndices = new Set(Array.from({ length: labelCount },
    (_, i) => Math.round(i * (model.points.length - 1) / Math.max(1, labelCount - 1))))
  const labelPoints = model?.points.filter((_, index) => labelIndices.has(index)) ?? []

  return <section className="admin-member-trend" aria-labelledby={titleId}>
    <header className="admin-trend-header">
      <h2 id={titleId}><AdminIcon path="M3 19h18M4 15l5-6 4 3 7-9m-5 0h5v5" />Évolution des adhérents</h2>
      <div className="admin-trend-periods" role="group" aria-label="Période du graphique">
        {MEMBER_TREND_PERIODS.map(([value, label]) => <button key={value} type="button"
          aria-pressed={period === value} onClick={() => { (onPeriodChange ?? setPeriod)(value); setActiveDate(null) }}>{label}</button>)}
      </div>
    </header>
    {loading ? <div className="admin-trend-empty" role="status" aria-live="polite"><p>Chargement de l’évolution des adhérents…</p></div>
      : error ? <div className="admin-trend-empty" role="alert"><p>{error}</p>
        {onRetry && <button type="button" className="button-outline" onClick={onRetry}>Réessayer</button>}</div>
        : !model ? <div className="admin-trend-empty" role="status">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M4 4v16h16M8 13l4-4 4 2 4-6" />
      </svg>
      <p>Données indisponibles</p>
      <span>Les statistiques réelles ne sont pas encore connectées.</span>
    </div> : <figure className="admin-trend-figure">
      <figcaption>Nombre d’adhérents · Survolez ou sélectionnez un point pour afficher sa valeur.</figcaption>
      <div className="admin-trend-chart">
        <div className="admin-trend-y" aria-label="Nombre d’adhérents">
          {model.ticks.map(tick => <span key={tick}>{tick.toLocaleString('fr-FR')}</span>)}
        </div>
        <div className="admin-trend-plot" onPointerMove={event => {
          const bounds = event.currentTarget.getBoundingClientRect()
          const x = Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100))
          const nearest = model.points.reduce((best, point) => Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best)
          setActiveDate(nearest.date)
        }} onPointerLeave={() => setActiveDate(null)}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff7600" stopOpacity=".38" /><stop offset="100%" stopColor="#ff7600" stopOpacity=".02" />
            </linearGradient></defs>
            {[0, 25, 50, 75, 100].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} className="admin-trend-grid" />)}
            {model.points.length > 1 && <polygon fill={`url(#${gradientId})`}
              points={`0,100 ${model.points.map(point => `${point.x},${point.y}`).join(' ')} 100,100`} />}
            {model.points.length > 1 && <polyline className="admin-trend-line"
              points={model.points.map(point => `${point.x},${point.y}`).join(' ')} />}
          </svg>
          {model.points.map(point => <button type="button" key={point.date} className="admin-trend-point"
            data-marker={labelPoints.includes(point) || activeDate === point.date}
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            aria-label={`${formatMemberTrendDate(point.date)} : ${point.count.toLocaleString('fr-FR')} adhérents`}
            aria-describedby={activeDate === point.date ? tooltipId : undefined}
            onPointerEnter={() => setActiveDate(point.date)} onPointerLeave={() => setActiveDate(null)}
            onFocus={() => setActiveDate(point.date)} onBlur={() => setActiveDate(null)}
            onClick={() => setActiveDate(point.date)}
            onKeyDown={event => { if (event.key === 'Escape') setActiveDate(null) }} />)}
        </div>
        <div className="admin-trend-x" aria-label="Dates">
          {labelPoints.map(point => <span key={point.date}>{formatMemberTrendDate(point.date)}</span>)}
        </div>
      </div>
      {active && <div className="admin-trend-tooltip" role="tooltip" id={tooltipId}>
        <span>{formatMemberTrendDate(active.date)}</span><strong>{active.count.toLocaleString('fr-FR')} adhérents</strong>
      </div>}
    </figure>}
    <p className="admin-trend-source">{warning || 'Courbe fondée sur les dates enregistrées des comptes actuellement MEMBER ; certaines dates historiques peuvent provenir d’une migration.'}</p>
  </section>
}
