import { useEffect, useRef, useState } from 'react'
import { getApi, apiResourceUrl } from '../api.js'
import { readHealthDescription } from '../utils/healthDescription.js'
import RecipePhoto from '../components/RecipePhoto.jsx'
import TrophyMedal from '../components/TrophyMedal.jsx'
import { mealCategoryPhoto } from '../utils/recipePhotoSources.js'
import './MemberHistory.css'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })
const dayKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' })
const timeFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const categories = { MEASUREMENTS: 'Mesures corporelles', INJURY: 'Blessure', ALLERGY: 'Allergie', LIMITATION: 'Limitation physique' }
const actions = { INSERT: 'Ajout', UPDATE: 'Modification', DELETE: 'Suppression' }
function healthDetails(event) {
  const value = JSON.parse(event.afterData || event.beforeData || '{}')
  if (event.subject === 'MEASUREMENTS') return `Taille : ${value.height_cm == null ? 'Non renseignée' : `${number.format(value.height_cm)} cm`} · Poids : ${value.weight_kg == null ? 'Non renseigné' : `${number.format(value.weight_kg)} kg`}`
  const fields = readHealthDescription(event.subject, value.description || '')
  return fields.free ? fields.description : Object.entries(fields).filter(([key,v]) => !['free','description'].includes(key) && v).map(([,v]) => v).join(' · ')
}
const historyCategories = [['HEALTH', 'Santé', 'événement', 'événements'], ['NUTRITION', 'Nutrition', 'repas', 'repas'], ['BADGES', 'Badges', 'trophée obtenu', 'trophées obtenus']]
function HistoryIcon({ kind }) {
  const paths = {
    HEALTH: 'M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 4 1 9 8 15 7-6 12-11 8-15ZM3 12h4l2-4 4 8 2-4h6',
    NUTRITION: 'M5 3v7m3-7v7M3 6h7m-4 4v11M18 3v18m0-18c-4 3-4 9 0 9',
    BADGES: 'M7 3h10v5a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4M12 13v6m-4 2h8',
    MEASUREMENTS: 'M4 5h16v15H4ZM8 9h8m-4 0V6M8 16h8',
    INJURY: 'm4 8 4-4a2 2 0 0 1 3 0l9 9a2 2 0 0 1 0 3l-4 4a2 2 0 0 1-3 0L4 11a2 2 0 0 1 0-3Zm5 1 6 6m-6 0 6-6',
    ALLERGY: 'M12 3 2 21h20L12 3Zm0 6v5m0 3v1',
    LIMITATION: 'M4 21h16M8 17l4-7 5 4 2 7M12 10l2-5 5 3m-5-3-4 1-3 5',
    info: 'M12 11v6m0-10v1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
    refresh: 'M20 7v5h-5M4 17v-5h5M5 7a8 8 0 0 1 13-2l2 3M4 16l2 3a8 8 0 0 0 13-2',
    arrow: 'M4 12h16m-5-5 5 5-5 5',
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind] || paths.HEALTH} /></svg>
}
export default function MemberHistory({ onNavigate }) {
  const surface=useRef(null)
  const revealed=useRef(new WeakSet())
  const [filter,setFilter] = useState('ALL')
  const [retry,setRetry] = useState(0)
  const [result,setResult] = useState({ loading: true, data: null, error: '' })
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    async function refresh() {
      try {
        const data = await getApi('/me/history',controller.signal)
        if (active) setResult({ loading: false, data, error: '' })
      } catch (error) {
        if (active && error.name !== 'AbortError') setResult({ loading: false, data: null, error: error.message || 'Historique indisponible.' })
      }
    }
    refresh()
    const timer = setInterval(refresh,60000)
    window.addEventListener('focus',refresh)
    return () => { active=false; controller.abort(); clearInterval(timer); window.removeEventListener('focus',refresh) }
  },[retry])
  const data=result.data
  const entries = data ? [
    ...data.health.map(event=>({ key:`health-${event.id}`,category:'HEALTH',date:dayKey.format(new Date(event.occurredAt)),timestamp:event.occurredAt,subject:event.subject,title:`${categories[event.subject]} · ${actions[event.action]}`,detail:healthDetails(event) })),
    ...data.meals.map(meal=>({ key:`meal-${meal.id}`,category:'NUTRITION',meal,date:meal.date,title:meal.name,detail:`Repas du journal · ${meal.consumedPortions} portion(s) consommée(s) · ${meal.totals.calories.value == null ? 'Calories non renseignées' : `${number.format(meal.totals.calories.value)} kcal`}${meal.totals.calories.partial ? ' · Total partiel' : ''}` })),
    ...data.badges.map(badge=>({ key:`badge-${badge.code}`,category:'BADGES',badge,date:dayKey.format(new Date(badge.acquiredAt)),timestamp:badge.acquiredAt,title:badge.name,detail:'Trophée obtenu' })),
  ].sort((a,b)=>b.date.localeCompare(a.date)||(b.timestamp||'').localeCompare(a.timestamp||'')||a.key.localeCompare(b.key)) : []
  const visible = entries.filter(entry=>filter==='ALL'||filter===entry.category)
  const days = new Map()
  visible.forEach(entry=>{if(!days.has(entry.date))days.set(entry.date,[]);days.get(entry.date).push(entry)})
  const counts = data ? { HEALTH:data.health.length, NUTRITION:data.meals.length, BADGES:data.badges.length } : null
  useEffect(()=>{
    const root=surface.current, motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    if(!root || !window.IntersectionObserver || motion.matches)return
    const observer=new IntersectionObserver(items=>items.forEach(item=>{if(item.isIntersecting){item.target.dataset.historyReveal='visible';revealed.current.add(item.target);observer.unobserve(item.target)}}),{root:root.closest('.member-profile'),threshold:0,rootMargin:'0px 0px -12px 0px'})
    const sections=[...root.querySelectorAll('.history-day')].filter(section=>!revealed.current.has(section))
    sections.forEach(section=>{section.dataset.historyReveal='pending';observer.observe(section)})
    function showAll(){if(motion.matches){sections.forEach(section=>{section.dataset.historyReveal='visible'});observer.disconnect()}}
    motion.addEventListener('change',showAll)
    return()=>{sections.forEach(section=>{section.dataset.historyReveal='visible'});observer.disconnect();motion.removeEventListener('change',showAll)}
  },[data,filter])
  return <section ref={surface} className="member-history" aria-labelledby="member-history-title" aria-busy={result.loading}>
    <header className="member-history-heading">
      <img className="history-hero-photo" src="/images/fitness-premium/functional.png" alt="" decoding="async" />
      <div className="history-hero-content"><p className="history-eyebrow">FITNESS FRANCHISE · VOTRE PARCOURS</p><h2 id="member-history-title">Mon <em>historique</em></h2><p>Santé, nutrition et trophées, réunis dans une vue privée.</p>
      <div className="history-hero-footer"><span className="history-period">{data ? <>Du {dateFormat.format(new Date(`${data.start}T12:00:00Z`))} au {dateFormat.format(new Date(`${data.end}T12:00:00Z`))}</> : 'Vos 30 derniers jours'}<small>30 derniers jours · Heure de Paris</small></span><button className="profile-cancel-button history-refresh" type="button" onClick={()=>{setResult(previous=>({...previous,loading:true}));setRetry(value=>value+1)}} disabled={result.loading}><HistoryIcon kind="refresh" />{result.loading ? 'Actualisation…' : 'Actualiser'}</button></div></div>
    </header>
    <div className="history-summary" aria-label="Synthèse des 30 derniers jours">{historyCategories.map(([key,label,singular,plural])=><article key={key} data-category={key}><span className="history-summary-icon"><HistoryIcon kind={key} /></span><div><h3>{label}</h3><strong>{!counts ? '—' : key==='HEALTH'&&!data.healthAvailable ? 'Indisponible' : number.format(counts[key])}</strong><p>{key==='HEALTH'&&data&&!data.healthAvailable ? 'Suivi non activé' : counts?.[key]===1 ? singular : plural}</p></div></article>)}</div>
    <div className="history-toolbar"><div className="history-filters" role="group" aria-label="Filtrer l’historique">{[['ALL','Tout'],['HEALTH','Santé'],['NUTRITION','Nutrition'],['BADGES','Badges']].map(([key,label])=><button type="button" key={key} data-category={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{key!=='ALL'&&<HistoryIcon kind={key} />}{label}</button>)}</div>
      <nav className="history-links" aria-label="Accéder aux fonctionnalités"><button type="button" onClick={()=>onNavigate('health')}>Mon dossier Santé<HistoryIcon kind="arrow" /></button><button type="button" onClick={()=>onNavigate('badges')}>Ma progression sportive<HistoryIcon kind="arrow" /></button><button type="button" onClick={()=>onNavigate('nutrition')}>Journal alimentaire<HistoryIcon kind="arrow" /></button></nav>
    </div>
    <aside className="history-information"><HistoryIcon kind="info" /><div><p>Les changements Santé sont enregistrés à partir de l’activation du suivi. Les repas sont classés par date du repas et reflètent le journal actuel ; ils ne constituent pas un historique de ses modifications ou suppressions.</p><p>Les éléments plus anciens sont masqués dans cette vue. Aucune donnée d’origine n’est supprimée.</p>{data && !data.healthAvailable && <p role="status">Le suivi des changements Santé attend l’activation de la migration. Aucune date passée n’est inventée.</p>}</div></aside>
    {result.loading ? <p className="history-state" role="status">Chargement de l’historique…</p> : result.error ? <p role="alert" className="profile-message profile-message-error">{result.error}</p> : visible.length ? <div className="history-timeline">{[...days].map(([date,events])=><section className="history-day" key={date} aria-label={dateFormat.format(new Date(`${date}T12:00:00Z`))}>
      <header className="history-day-heading"><span aria-hidden="true" /><h3><time dateTime={date}>{dateFormat.format(new Date(`${date}T12:00:00Z`))}</time></h3><small>{events.length} élément{events.length>1?'s':''}</small></header>
      <ol>{events.map(entry=><li className="history-event" key={entry.key} data-category={entry.category} data-metal={entry.badge?.code} data-subject={entry.subject}>
        <div className="history-event-visual">{entry.meal ? <RecipePhoto recipeId={entry.meal.recipeId} thumbnail src={entry.meal.hasPhoto ? apiResourceUrl(`/me/meals/${entry.meal.id}/photo`) : undefined} fallbackSrc={mealCategoryPhoto(entry.meal.type)} /> : entry.badge ? <TrophyMedal code={entry.badge.code} /> : <HistoryIcon kind={entry.subject} />}</div>
        <div className="history-event-content"><span className="history-kind">{entry.category==='HEALTH'?'Santé':entry.category==='NUTRITION'?'Nutrition':'Trophée obtenu'}</span><h4>{entry.title}</h4>
          {entry.meal ? <p>{entry.meal.consumedPortions} portion(s) consommée(s){entry.meal.totals.calories.partial && ' · Total partiel'}</p> : entry.category!=='BADGES' && <p>{entry.detail}</p>}
          {entry.timestamp && <time className="history-event-time" dateTime={entry.timestamp}>{entry.badge ? `Obtenu le ${dateFormat.format(new Date(entry.timestamp))}` : timeFormat.format(new Date(entry.timestamp))}</time>}
        </div>
        {entry.meal && <div className="history-event-calories"><strong>{entry.meal.totals.calories.value==null ? 'Non renseignées' : number.format(entry.meal.totals.calories.value)}</strong><span>{entry.meal.totals.calories.value==null ? 'Calories' : 'kcal consommées'}</span></div>}
      </li>)}</ol>
    </section>)}</div> : <p className="history-empty" role="status">Aucun élément dans cette rubrique sur les 30 derniers jours.</p>}
  </section>
}
