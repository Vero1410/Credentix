import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './auth-context'
import api from '../services/api'

function readStoredOrganization() {
  try {
    return JSON.parse(localStorage.getItem('credentix_organization')) || null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(readStoredOrganization)
  const [loading, setLoading] = useState(false)

  const persistSession = useCallback((accessToken, nextOrganization) => {
    localStorage.setItem('credentix_access_token', accessToken)
    localStorage.setItem('credentix_organization', JSON.stringify(nextOrganization))
    setOrganization(nextOrganization)
  }, [])

  const login = useCallback(async (credentials) => {
    setLoading(true)
    try {
      const response = await api.post('/auth/login', credentials)
      persistSession(response.data.accessToken, response.data.organization)
      return response.data.organization
    } finally {
      setLoading(false)
    }
  }, [persistSession])

  const register = useCallback(async (details) => {
    setLoading(true)
    try {
      const response = await api.post('/auth/register', details)
      persistSession(response.data.accessToken, response.data.organization)
      return response.data.organization
    } finally {
      setLoading(false)
    }
  }, [persistSession])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Local state is always cleared even if the server is unavailable.
    }
    localStorage.removeItem('credentix_access_token')
    localStorage.removeItem('credentix_organization')
    setOrganization(null)
  }, [])

  const value = useMemo(() => ({
    organization,
    isAuthenticated: Boolean(organization && localStorage.getItem('credentix_access_token')),
    loading,
    login,
    register,
    logout,
  }), [organization, loading, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
