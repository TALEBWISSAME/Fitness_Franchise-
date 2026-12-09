import { useEffect, useState } from 'react'
import { writeApi } from './api.js'
import { loginSession, readSessionProfile, updateSessionProfile } from './authSession.js'
import { createSessionGuard } from './sessionGuard.js'

import { AuthContext } from './authContext.js'
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [guard] = useState(createSessionGuard)
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const isCurrent = guard.begin()
    const expire = () => { guard.invalidate(); setUser(null); setLoading(false); setError('Votre session a expiré. Reconnectez-vous.') }
    window.addEventListener('session-expired', expire)
    readSessionProfile(controller.signal).then(profile => { if (active && isCurrent()) setUser(profile) })
      .catch(err => { if (active && isCurrent() && err.status !== 401) setError('Impossible de vérifier la session.') })
      .finally(() => { if (active && isCurrent()) setLoading(false) })
    return () => { active = false; controller.abort(); window.removeEventListener('session-expired', expire) }
  }, [guard])
  useEffect(() => {
    if (!user) return
    let active = true
    const controller = new AbortController()
    async function verifySession() {
      const isCurrent = guard.beginRefresh()
      if (!isCurrent) return
      try {
        const profile = await readSessionProfile(controller.signal)
        if (active && isCurrent()) setUser(profile)
      } catch (err) {
        if (active && isCurrent() && err.status === 401) {
          window.dispatchEvent(new Event('session-expired'))
        }
      }
    }
    window.addEventListener('focus', verifySession)
    return () => { active = false; controller.abort(); window.removeEventListener('focus', verifySession) }
  }, [user, guard])
  async function login(email, password) {
    const { isCurrent, finish } = guard.beginMutation()
    setUser(null)
    try {
      const profile = await loginSession(email, password)
      if (isCurrent()) { setError(''); setUser(profile) }
    } finally {
      finish()
      if (isCurrent()) setLoading(false)
    }
  }
  async function logout() {
    const { isCurrent, finish } = guard.beginMutation()
    try {
      await writeApi('/auth/logout', {})
      if (isCurrent()) { setUser(null); setError(''); setLoading(false) }
    } finally { finish() }
  }
  async function updateProfile(profile) {
    const { isCurrent, finish } = guard.beginMutation()
    try {
      const updatedProfile = await updateSessionProfile(profile)
      if (isCurrent()) { setUser(updatedProfile); setError('') }
      return updatedProfile
    } finally { finish() }
  }
  return <AuthContext.Provider value={{ user, role: user?.role ?? null, loading, error, login, logout, updateProfile }}>{children}</AuthContext.Provider>
}
