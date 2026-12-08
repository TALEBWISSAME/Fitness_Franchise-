import { useCallback, useEffect, useRef, useState } from 'react'
import { getApi, writeApi } from '../api.js'

// One server-backed list per mounted view; events keep the public and personal views aligned.
export default function useNutritionFavorites() {
  const [favorites, setFavorites] = useState([])
  const [loadedVersion, setLoadedVersion] = useState(-1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [version, setVersion] = useState(0)
  const loading = loadedVersion !== version
  const pending = useRef(false)
  const reload = useCallback(() => setVersion(value => value + 1), [])
  useEffect(() => {
    window.addEventListener('nutrition-favorites-changed', reload)
    return () => window.removeEventListener('nutrition-favorites-changed', reload)
  }, [reload])
  useEffect(() => {
    const controller = new AbortController()
    getApi('/me/nutrition/favorites', controller.signal).then(data => {
      if (!controller.signal.aborted) { setFavorites(data); setError('') }
    }).catch(err => { if (!controller.signal.aborted) setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoadedVersion(version) })
    return () => controller.abort()
  }, [version])
  async function toggle(recipeId) {
    if (pending.current || loading) return
    pending.current = true; setBusy(recipeId); setError('')
    const removing = favorites.includes(recipeId)
    try {
      await writeApi(`/me/nutrition/favorites${removing ? '/remove' : ''}`, { recipeId })
      setFavorites(previous => removing ? previous.filter(id => id !== recipeId) : [...new Set([...previous, recipeId])])
      window.dispatchEvent(new Event('nutrition-favorites-changed'))
    } catch (err) { setError(err.message) }
    finally { pending.current = false; setBusy(null) }
  }
  return { favorites, loading, error, busy, toggle, reload }
}
