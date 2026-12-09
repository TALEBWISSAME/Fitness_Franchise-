import { useId, useState } from 'react'
import './AdminSessionDistribution.css'
import AdminIcon from './AdminIcon.jsx'

export default function AdminSessionDistribution({ model, loading = false, error, onRetry }) {
  const titleId = useId()
  const tooltipId = useId()
  const [activeCategory, setActiveCategory] = useState(null)
  const active = model?.segments.find(segment => segment.category === activeCategory)
  const percentage = fraction => new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 }).format(fraction)
  const number = count => count.toLocaleString('fr-FR')

  return <section className="admin-session-distribution" aria-labelledby={titleId} aria-busy={loading}>
    <h2 id={titleId}><AdminIcon path="M10 3a9 9 0 1 0 11 11h-8a3 3 0 0 1-3-3V3Zm4 0v7h7a9 9 0 0 0-7-7Z" />Répartition des séances</h2>
    <p className="admin-distribution-caption">Par catégorie d’équipement</p>
    {loading && <p className="admin-distribution-empty" role="status">Chargement de la répartition des séances…</p>}
    {error && <div className="admin-distribution-empty" role="alert">
      <p>{error}</p><button className="button-outline" type="button" onClick={onRetry}>Réessayer</button>
    </div>}
    {model?.total === 0 && <p className="admin-distribution-zero" role="status">Aucune séance enregistrée.</p>}
    {model?.total > 0 && <>
      <figure className="admin-distribution-figure" aria-label={`Répartition de ${number(model.total)} séances`}>
        <div className="admin-donut">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {model.segments.map(segment => <circle key={segment.category}
              cx="60" cy="60" r="46" fill="none" stroke={segment.color} strokeWidth="16"
              pathLength="100" strokeDasharray={`${segment.fraction * 100} ${100 - segment.fraction * 100}`}
              strokeDashoffset={-segment.offset * 100} transform="rotate(-90 60 60)"
              onPointerEnter={() => setActiveCategory(segment.category)} onPointerLeave={() => setActiveCategory(null)}>
              <title>{`${segment.category} : ${number(segment.count)} (${percentage(segment.fraction)})`}</title>
            </circle>)}
          </svg>
          <div className="admin-donut-center"><strong>{number(model.total)}</strong><span>Séances</span></div>
        </div>
      </figure>
      <ul className="admin-distribution-legend" aria-label="Catégories des séances">
        {model.segments.map(segment => <li key={segment.category}>
          <button type="button" aria-describedby={activeCategory === segment.category ? tooltipId : undefined}
            onPointerEnter={() => setActiveCategory(segment.category)} onPointerLeave={() => setActiveCategory(null)}
            onFocus={() => setActiveCategory(segment.category)} onBlur={() => setActiveCategory(null)}
            onClick={() => setActiveCategory(segment.category)}
            onKeyDown={event => { if (event.key === 'Escape') setActiveCategory(null) }}>
            <span className="admin-distribution-swatch" style={{ background: segment.color }} aria-hidden="true" />
            <span className="admin-distribution-category">{segment.category}</span>
            <b className="admin-distribution-count">{number(segment.count)}</b>
            <strong>{percentage(segment.fraction)}</strong>
          </button>
        </li>)}
      </ul>
    </>}
    {active && <div className="admin-distribution-tooltip" role="tooltip" id={tooltipId}>
      {active.category} : {number(active.count)} ({percentage(active.fraction)})
    </div>}
  </section>
}

