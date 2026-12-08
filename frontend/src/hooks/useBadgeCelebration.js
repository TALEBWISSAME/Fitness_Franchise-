import { useCallback, useRef, useState } from 'react'
import { newlyUnlocked } from '../utils/badgeTrophies.js'

export default function useBadgeCelebration(initial = null) {
  const previous = useRef(initial)
  const sequence = useRef(0)
  const [queue, setQueue] = useState([])
  const observe = useCallback(data => {
    if (!data.completionAvailable) return
    const badges = newlyUnlocked(previous.current, data)
    previous.current = data
    if (badges.length) setQueue(current => [...current, { id: ++sequence.current, badges }])
  }, [])
  const dismiss = useCallback(() => setQueue(current => current.slice(1)), [])
  function reset(data) { previous.current = data; setQueue([]) }
  return { celebration: queue[0] ?? null, observe, reset, dismiss }
}
