import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../authContext.js'
import { getApi, writeApi } from '../api.js'
import TrainingWorkspace from '../components/training/TrainingWorkspace.jsx'
import './TrainingPage.css'

export default function TrainingPage({ onNavigate }) {
  const { user, loading: authLoading, logout } = useAuth()
  const [context, setContext] = useState(null)
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  const active = useRef(false)
  const saving = useRef(false)
  const userId = user?.id

  useEffect(() => {
    active.current = true
    if (!userId) return () => { active.current = false }
    const controller = new AbortController()
    async function load() {
      try {
        const ctx = await getApi('/training/context', controller.signal)
        const list = ['COACH', 'MEMBER'].includes(ctx.role) ? await getApi('/training/programs', controller.signal) : []
        if (!controller.signal.aborted) { setContext(ctx); setPrograms(list); setError('') }
      } catch (e) {
        if (!controller.signal.aborted) {
          setContext(null)
          setPrograms([])
          setError(e.message)
        }
      }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    let lastValidation = 0
    function revalidate() {
      if (document.visibilityState !== 'visible' || Date.now() - lastValidation < 1000) return
      lastValidation = Date.now()
      setContext(null)
      setPrograms([])
      setLoading(true)
      setRevision(value => value + 1)
    }
    window.addEventListener('focus', revalidate)
    document.addEventListener('visibilitychange', revalidate)
    load()
    return () => {
      controller.abort()
      window.removeEventListener('focus', revalidate)
      document.removeEventListener('visibilitychange', revalidate)
      active.current = false
    }
  }, [userId, revision])

  function refresh() {
    setContext(null)
    setPrograms([])
    setLoading(true)
    setRevision(value => value + 1)
  }

  async function save(path, body, method, message) {
    if (saving.current) return false
    saving.current = true; setBusy(true); setError(''); setNotice('')
    try {
      const response = await writeApi(path, body, method)
      if (!active.current) return false
      // A failed refresh must not encourage re-submission of a successful creation.
      setNotice(message)
      try {
        const list = await getApi('/training/programs')
        if (active.current) setPrograms(list)
      } catch (e) {
        if (active.current) {
          setContext(null)
          setPrograms([])
          setError(`Enregistrement effectué. Actualisation impossible : ${e.message}`)
        }
      }
      return response || true
    } catch (e) {
      if (active.current) {
        if (e.status === 401 || e.status === 403 || e.status === 404) {
          setContext(null)
          setPrograms([])
        }
        setError(e.message)
      }
      return false
    }
    finally { saving.current = false; if (active.current) setBusy(false) }
  }

  if (authLoading || loading) return <p role="status">Chargement de votre espace sportif…</p>
  if (!user) return <section className="coaching-page"><h1>Programmes et coaching</h1><p>Connectez-vous pour consulter votre espace sportif.</p><button className="button-primary" onClick={() => onNavigate('login')}>Se connecter</button></section>
  return <TrainingWorkspace context={context} programs={programs} user={user} busy={busy} error={error} notice={notice}
    onNavigate={onNavigate} onRefresh={refresh}
    onLogout={async () => { await logout(); onNavigate('login') }}
    onCreate={draft => save('/training/programs', draft, 'POST', 'Le programme a été créé et transmis à l’adhérent.')}
    onResult={(id, result) => save(`/training/exercises/${id}/result`, result, 'PUT', 'Votre résultat est enregistré.')} />
}
