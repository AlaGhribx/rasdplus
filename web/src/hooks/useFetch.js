import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import { useLocale } from '../context/contexts'

/**
 * GET a path and keep the result in state. Pass a null path to wait, and `pollMs` to refresh
 * while the tab is visible. Data already displayed is kept when a refresh fails.
 */
export default function useFetch(path, params, { pollMs } = {}) {
  const { lang } = useLocale()
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [version, setVersion] = useState(0)
  const key = path && JSON.stringify([path, params ?? {}, lang])
  const reload = useCallback(() => setVersion((current) => current + 1), [])
  // Show the answer of a write at once instead of waiting for the next read.
  const replace = useCallback((data) => setState((previous) => ({ ...previous, data, error: null })), [])

  useEffect(() => {
    if (!key) return undefined
    const controller = new AbortController()
    const [url, query] = JSON.parse(key)

    api
      .get(url, { params: query, signal: controller.signal })
      .then(({ data }) => setState({ key, data, error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState((previous) => ({ key, data: previous.key === key ? previous.data : null, error }))
        }
      })

    return () => controller.abort()
  }, [key, version])

  useEffect(() => {
    if (!key || !pollMs) return undefined
    const timer = setInterval(() => {
      if (!document.hidden) reload()
    }, pollMs)
    return () => clearInterval(timer)
  }, [key, pollMs, reload])

  return { data: state.data, error: state.error, loading: Boolean(key) && state.key !== key, reload, replace }
}
