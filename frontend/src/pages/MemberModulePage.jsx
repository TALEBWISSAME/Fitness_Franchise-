import { useEffect, useState } from 'react'
import { getApi } from '../api.js'
import HealthRecord from '../components/HealthRecord.jsx'
import ProfilePage from './ProfilePage.jsx'
import './MemberModulePage.css'

// Move the existing modules, without duplicating their data or business logic.
export default function MemberModulePage({ kind, user, loading, error, onNavigate }) {
  const [access,setAccess]=useState(null)
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    if(!user)return
    const controller=new AbortController()
    getApi('/training/context',controller.signal).then(data=>setAccess({userId:user.id,role:data.role})).catch(err=>{
      if(!controller.signal.aborted)setAccess({userId:user.id,error:err.message})
    })
    return()=>controller.abort()
  },[user,retry])
  const current=access?.userId===user?.id?access:null
  return <ProfilePage activePage={kind} user={user} loading={loading} error={error} onNavigate={onNavigate}>
    {!current ? <p className="member-module-state" role="status">Vérification de votre accès…</p> : current.error ? <div className="member-module-state"><p role="alert">{current.error}</p><button className="profile-cancel-button" type="button" onClick={()=>setRetry(value=>value+1)}>Réessayer</button></div> : current.role!=='MEMBER' ? <div className="member-module-state"><h2>Espace réservé aux adhérents</h2><p>La consultation des informations autorisées reste accessible dans Programmes et coaching.</p><button className="profile-cancel-button" type="button" onClick={()=>onNavigate('training')}>Programmes et coaching</button></div> : <HealthRecord key={user.id} />}
  </ProfilePage>
}
