const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
export function HealthBmi({ record }) {
  const bmi = record?.heightCm > 0 && record?.weightKg > 0 ? record.weightKg / (record.heightCm / 100) ** 2 : null
  return <div className="health-bmi"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="68" /><circle cx="80" cy="80" r="68" className="health-bmi-accent" /></svg><div><span>IMC</span><strong>{bmi == null ? '—' : format.format(bmi)}</strong><small>{bmi == null ? 'Mesures requises' : 'Indicateur général'}</small></div></div>
}
function OverviewIcon({ name }) {
  const paths={height:'M8 3h8v18H8ZM8 7h4m-4 5h4m-4 5h4',weight:'M5 7h14l2 14H3L5 7Zm3 0V5a4 4 0 0 1 8 0v2m-4 4v3',INJURY:'M4 12h4l2-6 4 12 2-6h4',ALLERGY:'M12 3 2 21h20L12 3Zm0 6v5m0 3v1',LIMITATION:'M4 21h16M8 17l4-7 5 4 2 7M12 10l2-5 5 3m-5-3-4 1-3 5',sharing:'M7 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 2a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 21v-3c0-6 10-6 10 0v3m2-6c4-2 8 0 8 4v2',arrow:'M5 12h14m-5-5 5 5-5 5'}
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}
const shortcuts=[
  ['INJURY','Blessures','/images/fitness-premium/lower-body.png'],
  ['ALLERGY','Allergies','/images/fitness-premium/gym-interior.png'],
  ['LIMITATION','Limitations physiques','/images/fitness-premium/functional.png'],
  ['sharing','Partage avec mon coach','/images/home-premium/invitation.png'],
]
export default function HealthOverview({ record, sharing, onRecord, onMeasures, onSharing }) {
  const count = (sharing?.measurements.length ?? 0) + (sharing?.items.length ?? 0) + (sharing?.nutrition.length ?? 0)
  return <div className="health-overview">
    <section className="health-summary-measures" aria-label="Mes mesures corporelles">
      {[['heightCm','Taille','cm','height'],['weightKg','Poids','kg','weight']].map(([key,label,unit,icon])=><article className="health-overview-metric" data-measure={key} key={key}><span className="health-metric-icon"><OverviewIcon name={icon} /></span><h3>{label}</h3><p><strong>{record?.[key]==null ? 'Non renseigné'+(key==='heightCm'?'e':'') : format.format(record[key])}</strong>{record?.[key]!=null&&<span>{unit}</span>}</p></article>)}
      <article className="health-overview-metric health-overview-bmi" aria-label="Indice de masse corporelle"><HealthBmi record={record} /></article>
    </section>
    <div className="health-overview-measure-footer"><p className="health-hint">L’IMC est un repère général, pas un diagnostic ni une évaluation complète de la santé. Aucun historique de poids n’est enregistré actuellement.</p><button className="profile-cancel-button" type="button" onClick={onMeasures}>Modifier les mesures</button></div>
    <section className="health-overview-dossier"><header className="health-overview-heading"><h3>Mon dossier médical</h3><p className="health-hint">Vos informations, sous votre contrôle.</p></header>
      <div className="health-overview-shortcuts">{shortcuts.map(([key,label,photo])=><button className="health-shortcut-card" type="button" key={key} onClick={()=>key==='sharing'?onSharing():onRecord(key)}>
        <img src={photo} alt="" loading="lazy" decoding="async" /><span className="health-shortcut-content"><span className="health-shortcut-icon"><OverviewIcon name={key} /></span><strong>{label}</strong><span className="health-shortcut-count">{key==='sharing' ? sharing ? count ? `${count} autorisation(s) active(s)` : 'Aucune donnée partagée.' : 'Vérification des autorisations…' : `${record?.items.filter(item=>item.category===key).length ?? 0} renseignée(s)`}</span><span className="health-shortcut-action">{key==='sharing'?'Gérer le partage':'Consulter'}<OverviewIcon name="arrow" /></span></span>
      </button>)}</div>
    </section>
  </div>
}
