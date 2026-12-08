const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
).replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status, errors = null, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
    this.data = data
  }
}

/**
 * Reusable fetch wrapper configured for HireConnect's HTTP-only cookie auth.
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, signal } = options
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`

  const requestHeaders = { ...headers }
  if (body !== undefined && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${normalizedEndpoint}`, {
      method,
      headers: requestHeaders,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(
      'Unable to reach the HireConnect server. Please verify the backend is running.',
      0,
    )
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const message =
      data?.message || `Request failed with status ${response.status}.`
    throw new ApiError(message, response.status, data?.errors || null, data)
  }

  return data
}
