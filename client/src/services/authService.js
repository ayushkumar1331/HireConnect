import { apiRequest } from './api'

export function registerAccount({ fullName, email, password, role }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName, email, password, role },
  })
}

export function loginAccount({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export function logoutAccount() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  })
}

export function fetchCurrentUser(signal) {
  return apiRequest('/auth/me', {
    method: 'GET',
    signal,
  })
}
