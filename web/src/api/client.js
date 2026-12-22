import axios from 'axios'

export const TOKEN_KEY = 'rasdplus.token'
export const LANGUAGE_KEY = 'rasdplus.language'
export const SESSION_EXPIRED = 'rasdplus:session-expired'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api',
  headers: { Accept: 'application/json' },
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = localStorage.getItem(LANGUAGE_KEY) ?? 'ar'
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // An expired or revoked token: the interface goes back to the guest state.
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event(SESSION_EXPIRED))
    }
    return Promise.reject(error)
  },
)

/** Turn any request failure into { message, fields } ready to be displayed. */
export function describeError(error, t) {
  const status = error.response?.status
  if (!status) return { message: t('errorNetwork'), fields: {} }
  if (status === 429) return { message: t('errorTooMany'), fields: {} }
  if (status === 413) return { message: t('errorTooLarge'), fields: {} }
  if (status === 404) return { message: t('errorNotFound'), fields: {} }
  if (status >= 500) return { message: t('errorServer'), fields: {} }

  const errors = error.response.data?.errors ?? {}
  const fields = Object.fromEntries(Object.entries(errors).map(([name, messages]) => [name, messages[0]]))
  return { message: Object.values(fields)[0] ?? error.response.data?.message ?? t('errorServer'), fields }
}

/** Files must go through POST: PHP does not parse multipart bodies on PATCH. */
export function toFormData(values, method) {
  const form = new FormData()
  if (method) form.append('_method', method)
  for (const [name, value] of Object.entries(values)) {
    if (value !== null && value !== undefined && value !== '') form.append(name, value)
  }
  return form
}

export async function downloadCsv(path, params) {
  const response = await api.get(path, { params, responseType: 'blob' })
  const name = /filename="?([^";]+)/.exec(response.headers['content-disposition'] ?? '')?.[1] ?? 'rasdplus.csv'
  const url = URL.createObjectURL(response.data)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default api
