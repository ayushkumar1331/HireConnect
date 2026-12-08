import { useCallback, useEffect, useState } from 'react'
import {
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../services/authService'
import { AuthContext } from './useAuth'

/**
 * Provides authenticated user state backed by the server's HTTP-only JWT cookie.
 * No passwords or JWTs are ever stored in localStorage.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

  const refreshUser = useCallback(async (signal) => {
    try {
      const data = await fetchCurrentUser(signal)
      setUser(data?.user || null)
      return data?.user || null
    } catch (error) {
      if (error.name !== 'AbortError') {
        setUser(null)
      }
      return null
    } finally {
      if (!signal?.aborted) {
        setIsAuthLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function hydrateUser() {
      try {
        const data = await fetchCurrentUser(controller.signal)
        setUser(data?.user || null)
      } catch (error) {
        if (error.name !== 'AbortError') {
          setUser(null)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsAuthLoading(false)
        }
      }
    }

    hydrateUser()
    return () => controller.abort()
  }, [])

  const register = useCallback(async (payload) => {
    const data = await registerAccount(payload)
    setUser(data?.user || null)
    return data
  }, [])

  const login = useCallback(async (payload) => {
    const data = await loginAccount(payload)
    setUser(data?.user || null)
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutAccount()
    } finally {
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAuthLoading,
        register,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
