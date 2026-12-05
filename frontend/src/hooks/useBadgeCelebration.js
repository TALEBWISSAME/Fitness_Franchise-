import { useCallback, useEffect, useRef, useState } from 'react'
import { newlyUnlocked } from '../utils/badgeTrophies.js'

export default function useBadgeCelebration(initial = null) {
  const previous = useRef(initial)
  const sequence = useRef(0)
  const [celebration, setCelebration] = useState(null)
  useEffect(() => {
    if (!celebration) return
    const timer = setTimeout(() => setCelebration(null), 4500)
    return () => clearTimeout(timer)
  }, [celebration])
  const observe = useCallback(data => {
    if (!data.completionAvailable) return
    const badges = newlyUnlocked(previous.current, data)
    previous.current = data
    if (badges.length) setCelebration({ id: ++sequence.current, badges })
  }, [])
  function reset(data) { previous.current = data; setCelebration(null) }
  return { celebration, observe, reset }
}
