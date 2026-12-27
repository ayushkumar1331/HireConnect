import { useCallback, useEffect, useState } from 'react'
import {
  fetchSessionStatus,
  loginAccount,
  logoutAccount,
  registerAccount,
  updateAccountProfile,
} from '../services/authService'
import { AuthContext } from './useAuth'

/**
 * Provides authenticated user state backed by the server's HTTP-only JWT cookie.
 * Uses the non-401 /auth/session check on initial load so logged-out visitors
 * never trigger console 401 errors.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

  const refreshUser = useCallback(async (signal) => {
    try {
      const data = await fetchSessionStatus(signal)
      const nextUser = data?.authenticated ? data?.user || null : null
      setUser(nextUser)
      return nextUser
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
        const data = await fetchSessionStatus(controller.signal)
        setUser(data?.authenticated ? data?.user || null : null)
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

  const updateProfile = useCallback(async (payload) => {
    const data = await updateAccountProfile(payload)
    if (data?.user) {
      setUser(data.user)
    }
    return data
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: Boolean(user),
        isAuthLoading,
        register,
        login,
        logout,
        refreshUser,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
