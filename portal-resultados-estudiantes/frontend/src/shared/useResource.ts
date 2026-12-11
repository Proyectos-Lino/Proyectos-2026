import { useEffect, useState } from 'react'
import { message } from '../api/client'

export function useResource<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data: T | null; error: string | null; pending: boolean }>({
    data: null, error: null, pending: true,
  })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let current = true
    void load().then(
      data => { if (current) setState({ data, error: null, pending: false }) },
      error => { if (current) setState({ data: null, error: message(error), pending: false }) },
    )
    return () => { current = false }
  }, [load, version])

  return {
    ...state,
    reload: () => { setState(old => ({ ...old, pending: true, error: null })); setVersion(old => old + 1) },
  }
}

export function useDebounced(value: string, delay = 250) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timeout = window.setTimeout(() => setSettled(value.trim()), delay)
    return () => window.clearTimeout(timeout)
  }, [value, delay])
  return settled
}
