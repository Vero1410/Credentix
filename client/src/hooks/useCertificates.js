import { useCallback, useEffect, useState } from 'react'
import api, { getApiError } from '../services/api'

export default function useCertificates() {
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/certificates')
      setCertificates(response.data.certificates || [])
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to load certificate activity'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      reload()
    }, 0)
    return () => window.clearTimeout(timeoutId)
  }, [reload])

  return { certificates, loading, error, reload }
}
