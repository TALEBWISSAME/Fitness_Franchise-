import { useEffect, useState } from 'react'

export default function useAdminCount(readCount, errorMessage) {
  const [state, setState] = useState({ loading: true, count: null, error: '' })
  useEffect(() => {
    const controller = new AbortController()
    readCount(controller.signal)
      .then(count => { if (!controller.signal.aborted) setState({ loading: false, count, error: '' }) })
      .catch(() => {
        if (!controller.signal.aborted) setState({ loading: false, count: null, error: errorMessage })
      })
    return () => controller.abort()
  }, [readCount, errorMessage])
  return state
}
