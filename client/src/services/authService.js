import { apiRequest } from './api'

export function registerAccount({ fullName, email, password, role }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName, email, password, role },
  })
}

export function loginAccount({ email, password, rememberMe = true }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password, rememberMe },
  })
}

export function logoutAccount() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  })
}

export function fetchSessionStatus(signal) {
  return apiRequest('/auth/session', {
    method: 'GET',
    signal,
  })
}

export function fetchCurrentUser(signal) {
  return apiRequest('/auth/me', {
    method: 'GET',
    signal,
  })
}

export function updateAccountProfile(payload) {
  return apiRequest('/auth/profile', {
    method: 'PATCH',
    body: payload,
  })
}
