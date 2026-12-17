const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://hiring-dev.internal.kloudspot.com'

export const SOCKET_BASE_URL =
  import.meta.env.VITE_SOCKET_URL || API_BASE_URL

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function userMessageFor(status, purpose) {
  if (status === 400) {
    return purpose === 'login'
      ? 'Please check your login ID and password, then try again.'
      : 'Some of the information sent was invalid. Please try again.'
  }
  if (status === 401) {
    return purpose === 'login'
      ? 'That login ID or password is incorrect. Please try again.'
      : 'Your session has expired. Please sign in again.'
  }
  if (status === 403) return 'You do not have permission to access this information.'
  if (status === 404) return 'This service is not available right now. Please try again later.'
  if (status === 408) return 'The request took too long. Please check your connection and try again.'
  if (status === 409) {
    return 'This request could not be completed because the state has already changed.'
  }
  if (status === 422) return 'The information could not be processed. Please check the values and try again.'
  if (status === 429) return 'Too many attempts. Please wait a moment before trying again.'
  if (status >= 500) return 'The Kloudspot service is temporarily unavailable. Please try again shortly.'
  return 'We could not complete your request. Please try again.'
}

async function request(path, { method = 'GET', body, token, purpose } = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new ApiError('We could not reach Kloudspot. Please check your internet connection and try again.')
  }

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    const serverMessage = data?.errorMessage || data?.message
    throw new ApiError(serverMessage || userMessageFor(response.status, purpose), response.status)
  }
  return data
}

function findJwt(value) {
  if (typeof value === 'string' && value.split('.').length === 3) return value
  if (!value || typeof value !== 'object') return null
  return Object.values(value).map(findJwt).find(Boolean) || null
}

export async function login(credentials) {
  const response = await request('/api/auth/login', {
    method: 'POST',
    body: credentials,
    purpose: 'login',
  })
  const token = findJwt(response)
  if (!token) {
    throw new ApiError('We could not start your session. Please try signing in again.')
  }
  return { token, user: response?.user || null }
}

export const api = {
  // Health
  getHealth: () => request('/api/health'),
  getSecureHealth: (token) => request('/api/health/secure', { token }),

  // Sites
  getSites: (token) => request('/api/sites', { token }),
  getSiteById: (token, id) => request(`/api/sites/${encodeURIComponent(id)}`, { token }),

  // Analytics
  getFootfall: (token, body) =>
    request('/api/analytics/footfall', { method: 'POST', body, token }),
  getDwell: (token, body) =>
    request('/api/analytics/dwell', { method: 'POST', body, token }),
  getOccupancy: (token, body) =>
    request('/api/analytics/occupancy', { method: 'POST', body, token }),
  getDemographics: (token, body) =>
    request('/api/analytics/demographics', { method: 'POST', body, token }),
  getEntryExit: (token, body) =>
    request('/api/analytics/entry-exit', { method: 'POST', body, token }),

  // Simulation (Socket.IO real-time generator)
  simStart: (token) => request('/api/sim/start', { token }),
  simStop: (token) => request('/api/sim/stop', { token }),
}
