// src/hooks/useAuth.jsx
import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { authApi } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [token,   setToken]   = useState(null)
  const [loading, setLoading] = useState(true)   // true until initial check done

  // ── Rehydrate from localStorage on first mount ─────────────────
  useEffect(() => {
    try {
      const t = localStorage.getItem('erp_token')
      const u = localStorage.getItem('erp_user')
      if (t && t !== 'undefined' && u && u !== 'undefined') {
        setToken(t)
        setUser(JSON.parse(u))
      }
    } catch {
      // corrupt data — clear it
      localStorage.removeItem('erp_token')
      localStorage.removeItem('erp_user')
    } finally {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password })
    // Backend wraps all responses: { success, data: { token, user } }
    const payload = res.data?.data ?? res.data
    const { token: t, user: u } = payload

    if (!t) throw new Error('Server returned no token. Check seed was run: npx ts-node prisma/seed.ts')
    if (!u) throw new Error('Server returned no user object.')

    localStorage.setItem('erp_token', t)
    localStorage.setItem('erp_user', JSON.stringify(u))
    setToken(t)
    setUser(u)
    return u
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('erp_token')
    localStorage.removeItem('erp_user')
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isLoggedIn: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
