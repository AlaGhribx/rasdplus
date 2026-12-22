import { useEffect, useMemo, useState } from 'react'
import api, { SESSION_EXPIRED, TOKEN_KEY } from '../api/client'
import { AuthContext } from './contexts'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(() => !localStorage.getItem(TOKEN_KEY))

  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener(SESSION_EXPIRED, onExpired)

    if (localStorage.getItem(TOKEN_KEY)) {
      api
        .get('/me')
        .then(({ data }) => setUser(data.data))
        .catch(() => {})
        .finally(() => setReady(true))
    }

    return () => window.removeEventListener(SESSION_EXPIRED, onExpired)
  }, [])

  const value = useMemo(() => {
    const open = async (path, payload) => {
      const { data } = await api.post(path, payload)
      localStorage.setItem(TOKEN_KEY, data.token)
      setUser(data.user)
      return data.user
    }

    return {
      user,
      ready,
      isAdmin: user?.role === 'admin',
      isStaff: user?.role === 'admin' || user?.role === 'agent',
      login: (email, password) => open('/login', { email, password, device_name: 'web' }),
      register: (payload) => open('/register', payload),
      logout: async () => {
        await api.post('/logout').catch(() => {})
        localStorage.removeItem(TOKEN_KEY)
        setUser(null)
      },
    }
  }, [user, ready])

  return <AuthContext value={value}>{children}</AuthContext>
}
