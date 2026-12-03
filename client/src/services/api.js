import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('credentix_access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('credentix_access_token')
      localStorage.removeItem('credentix_organization')
    }
    return Promise.reject(error)
  },
)

export function getApiError(error, fallback = 'Something went wrong') {
  return error?.response?.data?.error || error?.message || fallback
}

export default api
