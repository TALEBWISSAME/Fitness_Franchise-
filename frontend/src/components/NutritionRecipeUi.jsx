import { useEffect, useId, useRef } from 'react'

export function RecipeUiIcon({ name = 'recipes' }) {
 const paths={search:'m16 16 5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',close:'m6 6 12 12M6 18 18 6',back:'M20 12H4m6-6-6 6 6 6',arrow:'M4 12h16m-5-5 5 5-5 5',favorite:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',recipes:'M7 12a4 4 0 1 1-2-7 4 4 0 0 1 7-1 4 4 0 0 1 7 1 4 4 0 1 1-2 7v8H7Zm0 4h10',breakfast:'M3 17h18M5 13a7 7 0 0 1 14 0M12 2v3M3 7l2 2m14 0 2-2',lunch:'M5 3v7m3-7v7M3 6h7m-4 4v11M18 3v18m0-18c-4 3-4 9 0 9',dinner:'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',snack:'M5 7h12l-2 14H7L5 7Zm2-4h8m2 6h3v7h-4',photo:'M4 7h4l2-3h4l2 3h4v13H4ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'}
 return <svg className="recipe-ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]||paths.recipes} /></svg>
}
export function RecipeSearch({ id, label, value, onChange, placeholder }) {
 const input=useRef(null)
 return <label className="recipe-editorial-search" htmlFor={id}><span>{label}</span><span className="recipe-search-control"><RecipeUiIcon name="search" /><input ref={input} id={id} type="search" aria-label={label} value={value} placeholder={placeholder} onChange={event=>onChange(event.target.value)} />{value&&<button type="button" aria-label={`Effacer : ${label}`} onClick={()=>{onChange('');input.current?.focus()}}><RecipeUiIcon name="close" /></button>}</span></label>
}
export function RecipeWorkspaceDialog({ title, children, onClose, busy=false, className='' }) {
 const dialog=useRef(null),id=useId(),close=useRef(onClose)
 useEffect(()=>{close.current=onClose},[onClose])
 useEffect(()=>{
  const element=dialog.current,opener=document.activeElement
  element.showModal()
  element.querySelector('input:not([type="file"]),button')?.focus()
  return()=>{element.close();if(opener?.isConnected&&!opener.disabled)opener.focus({preventScroll:true})}
 },[])
 return <dialog ref={dialog} className={`recipe-workspace-dialog ${className}`} aria-labelledby={id} onCancel={event=>{event.preventDefault();if(!busy)close.current()}}><header className="recipe-workspace-heading"><div><p className="nutrition-kicker">VOTRE CUISINE, VOS ENVIES</p><h2 id={id}>{title}</h2></div><button type="button" className="profile-cancel-button" aria-label={`Fermer : ${title}`} disabled={busy} onClick={onClose}><RecipeUiIcon name="close" /></button></header><div className="recipe-workspace-body">{children}</div></dialog>
}
