import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../authContext.js'
import { getApi } from '../api.js'
import BrandMark from './BrandMark.jsx'
import './NavigationPreview.css'

const memberLinks=[['home','Accueil'],['statistics','Mes statistiques'],['activities','Mes séances'],['equipment','Catalogue'],['profile','Mon profil'],['nutrition','Ma nutrition'],['wellness','Historique'],['training','Coaching']]
export default function NavigationPreview({ user,currentPage,onNavigate }) {
 const { logout }=useAuth()
 const [open,setOpen]=useState(false),[accountOpen,setAccountOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[context,setContext]=useState(null)
 const menu=useRef(null),account=useRef(null),header=useRef(null)
 useEffect(()=>{
  const controller=new AbortController()
  if(user) getApi('/training/context',controller.signal).then(data=>setContext({userId:user.id,role:data.role})).catch(()=>{})
  return()=>controller.abort()
 },[user])
 useEffect(()=>{
  function outside(event){if(header.current&&!header.current.contains(event.target)){setOpen(false);setAccountOpen(false)}}
  document.addEventListener('pointerdown',outside)
  return()=>document.removeEventListener('pointerdown',outside)
 },[])
 const role=context?.userId===user?.id?context?.role:null
 const links=!user ? [['home','Accueil'],['equipment','Catalogue'],['login','Connexion'],['register','Inscription']] : role==='COACH'||role==='ADMIN' ? memberLinks.filter(([key])=>['home','equipment','profile','training'].includes(key)) : memberLinks
 function navigate(key){setOpen(false);setAccountOpen(false);onNavigate(key)}
 function close(event){if(event.key!=='Escape')return;if(accountOpen){setAccountOpen(false);account.current?.focus()}else{setOpen(false);menu.current?.focus()}}
 function exit(){const url=new URL(window.location.href);url.searchParams.delete('navigation');window.location.assign(url.href)}
 let photo=''
 try { if(user)photo=localStorage.getItem(`fitness-franchise-profile-photo-${encodeURIComponent(String(user.id))}`)||'' }catch{ /* Same local avatar fallback as the profile. */ }
 return <header className="horizontal-preview" ref={header} onKeyDown={close} aria-label="Aperçu de navigation horizontale">
  <button className="horizontal-brand" type="button" aria-label="Fitness Franchise — Accueil" onClick={()=>navigate('home')}><BrandMark /></button>
  <button ref={menu} className="horizontal-hamburger" type="button" aria-controls="horizontal-preview-links" aria-expanded={open} aria-label={open?'Fermer le menu principal':'Ouvrir le menu principal'} onClick={()=>{setOpen(value=>!value);setAccountOpen(false)}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={open?'m6 6 12 12M6 18 18 6':'M3 7h18M3 12h18M3 17h18'} /></svg></button>
  <nav className="horizontal-links" id="horizontal-preview-links" aria-label="Navigation principale horizontale" data-open={open}>{links.map(([key,label])=><button type="button" key={key} aria-label={key==='wellness'?'Historique santé, nutrition et badges':key==='training'?'Programmes et coaching':label} aria-current={currentPage===key?'page':undefined} onClick={()=>navigate(key)}>{label}</button>)}</nav>
  <div className="horizontal-account">
   <button type="button" className="horizontal-exit" onClick={exit} title="Quitter l’aperçu et retrouver le menu latéral">Aperçu</button>
   {user && <><span className="horizontal-notification" aria-label="Notifications" title="Notifications"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" /></svg></span>
   <button ref={account} type="button" className="horizontal-account-toggle" aria-expanded={accountOpen} aria-controls="horizontal-account-menu" onClick={()=>{setAccountOpen(v=>!v);setOpen(false)}}><span className="horizontal-avatar">{photo?<img src={photo} alt="" />:(user.displayName||user.email).charAt(0).toUpperCase()}</span><span className="horizontal-account-name">{user.displayName}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg></button>
   <div id="horizontal-account-menu" className="horizontal-account-menu" hidden={!accountOpen}><p>{user.displayName}<small>{role==='COACH'?'Coach':role==='ADMIN'?'Administrateur':role==='MEMBER'?'Adhérent':'Compte connecté'}</small></p><button type="button" onClick={()=>navigate('profile')}>Mon profil</button><button type="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await logout();navigate('login')}catch{setError('Déconnexion impossible. Réessayez.')}finally{setBusy(false)}}}>{busy?'Déconnexion…':'Se déconnecter'}</button>{error&&<p role="alert">{error}</p>}</div></>}
  </div>
 </header>
}
