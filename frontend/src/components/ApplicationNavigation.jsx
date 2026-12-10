import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../authContext.js'
import { getApi } from '../api.js'
import BrandMark from './BrandMark.jsx'
import './ApplicationNavigation.css'

const memberLinks=[['profile','Mon profil'],['health','Mon espace santé'],['statistics','Mes statistiques'],['activities','Mes séances'],['equipment','Catalogue'],['nutrition','Ma nutrition'],['wellness','Mon historique'],['training','Programmes et coaching']]
const menuIcons = {
 profile:'M4 20c0-7 16-7 16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 health:'M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 4 1 9 8 15 7-6 12-11 8-15ZM3 12h4l2-4 4 8 2-4h6',
 badges:'M7 3h10v5a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4M12 13v6m-4 2h8',
 statistics:'M4 20h17M6 16v-4m6 4V8m6 8V4',
 activities:'M3 12h4l2-6 4 12 2-6h6',equipment:'M5 8v8m14-8v8M2 10v4m20-4v4M5 12h14',
 nutrition:'M5 3v7m3-7v7M3 6h7m-4 4v11M18 3v18m0-18c-4 3-4 9 0 9',
 wellness:'M4 5v5h5M4 10a8 8 0 1 1 1 8m7-11v5l3 2',
 training:'M4 5h16v16H4ZM8 3v4m8-4v4M4 11h16',
 logout:'M14 4h6v16h-6M3 12h12m-4-4 4 4-4 4',
 login:'M14 4h6v16h-6M3 12h12m-4-4 4 4-4 4',register:'M4 20c0-6 10-6 10 0M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m5 7h6m-3-3v6',
}
function MenuIcon({name}){return <svg className="horizontal-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={menuIcons[name]||menuIcons.profile} /></svg>}
export default function ApplicationNavigation({ user, role: sessionRole, currentPage, onNavigate }) {
 const { logout }=useAuth()
 const [hidden,setHidden]=useState(false),[accountOpen,setAccountOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[context,setContext]=useState(null)
 const account=useRef(null),header=useRef(null)
 useEffect(()=>{
  const controller=new AbortController()
  if(user) getApi('/training/context',controller.signal).then(data=>setContext({userId:user.id,role:data.role})).catch(()=>{})
  return()=>controller.abort()
 },[user])
 useEffect(()=>{
  function outside(event){if(header.current&&!header.current.contains(event.target)){setAccountOpen(false)}}
  document.addEventListener('pointerdown',outside)
  return()=>document.removeEventListener('pointerdown',outside)
 },[])
 const role=sessionRole || (context?.userId===user?.id?context?.role:null)
 const links=!user ? [['equipment','Catalogue'],['login','Connexion'],['register','Inscription']] : role==='ADMIN' ? [['admin','Espace administrateur'],['admin-members','Adhérents'],['admin-coaches','Coachs'],['admin-assignments','Attributions'],['admin-equipment','Machines']] : role==='COACH' ? [['coach','Espace coach'],['training','Programmes et séances'],['equipment','Catalogue'],['profile','Mon profil']] : role==='MEMBER' ? memberLinks : memberLinks.filter(([key])=>['equipment','profile','training'].includes(key))
 function navigate(key){setHidden(false);setAccountOpen(false);onNavigate(key)}
 function close(event){if(event.key==='Escape'&&accountOpen){setAccountOpen(false);account.current?.focus()}}
 useEffect(()=>{
  const positions=new WeakMap()
  const roots=[document.scrollingElement,...document.querySelectorAll('.member-profile,.statistics-main')]
  roots.forEach(root=>{if(root)positions.set(root,root.scrollTop)})
  let accumulated=0, frame=null
  function update(event){
   const target=event.target===document?document.scrollingElement:event.target
   if(!(target instanceof Element)||header.current?.contains(target))return
   const maximum=Math.max(0,target.scrollHeight-target.clientHeight)
   const y=Math.max(0,Math.min(target.scrollTop,maximum))
   const previous=positions.get(target)??0
   positions.set(target,y)
   const delta=y-previous
   if(accountOpen||header.current?.contains(document.activeElement)||y<48){accumulated=0;setHidden(false);return}
   accumulated=Math.sign(delta)===Math.sign(accumulated)?accumulated+delta:delta
   if(accumulated>30&&y>100){setHidden(true);accumulated=0}
   else if(accumulated < -10){setHidden(false);accumulated=0}
  }
  function scroll(event){
   // Scroll is captured: profile/statistics use their own scrolling containers.
   if(frame!==null)cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{frame=null;update(event)})
  }
  document.addEventListener('scroll',scroll,{capture:true,passive:true})
  return()=>{document.removeEventListener('scroll',scroll,true);if(frame!==null)cancelAnimationFrame(frame)}
 },[accountOpen,currentPage])
 let photo=''
 try { if(user)photo=localStorage.getItem(`fitness-franchise-profile-photo-${encodeURIComponent(String(user.id))}`)||'' }catch{ /* Same local avatar fallback as the profile. */ }
 return <><button className="horizontal-reveal" type="button" tabIndex={-1} aria-label="Afficher la navigation" data-hidden={hidden && !accountOpen} onPointerEnter={event=>{if(event.pointerType==='mouse')setHidden(false)}} onClick={()=>setHidden(false)} /><header className="horizontal-navigation" data-hidden={hidden && !accountOpen} ref={header} onFocusCapture={()=>setHidden(false)} onKeyDown={close} aria-label="Navigation principale">
  <button className="horizontal-brand" type="button" aria-label="Fitness Franchise — Accueil" onClick={()=>navigate('home')}><BrandMark /></button>
  <nav className="horizontal-home" aria-label="Accueil"><button type="button" aria-current={currentPage==='home'?'page':undefined} onClick={()=>navigate('home')}>Accueil</button></nav>
  <div className="horizontal-account">
   {user && <span className="horizontal-notification" aria-label="Notifications" title="Notifications"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" /></svg></span>}
   <button ref={account} type="button" className="horizontal-account-toggle" aria-label="Ouvrir le menu du profil" aria-expanded={accountOpen} aria-controls="horizontal-account-menu" onClick={()=>{setAccountOpen(v=>!v)}}><span className="horizontal-avatar">{photo?<img src={photo} alt="" />:user?(user.displayName||user.email).charAt(0).toUpperCase():<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 20c0-7 16-7 16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0" /></svg>}</span><span className="horizontal-account-name">{user?.displayName || 'Mon espace'}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg></button>
   <div id="horizontal-account-menu" className="horizontal-account-menu" hidden={!accountOpen} onBlur={event=>{if(!header.current?.contains(event.relatedTarget))setAccountOpen(false)}}>
    <p>{user?.displayName || 'Bienvenue'}<small>{role==='COACH'?'Coach':role==='ADMIN'?'Administrateur':role==='MEMBER'?'Adhérent':user?'Compte connecté':'Fitness Franchise'}</small></p>
    <nav aria-label="Navigation du profil">{links.map(([key,label])=><button type="button" key={key} aria-current={currentPage===key?'page':undefined} onClick={()=>navigate(key)}><MenuIcon name={key} /><span>{label}</span></button>)}</nav>
    {user && <button className="horizontal-logout" type="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await logout();navigate('login')}catch{setError('Déconnexion impossible. Réessayez.')}finally{setBusy(false)}}}><MenuIcon name="logout" /><span>{busy?'Déconnexion…':'Déconnexion'}</span></button>}
    {error&&<p role="alert">{error}</p>}
   </div>
  </div>
 </header></>
}
