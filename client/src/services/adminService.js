import { apiRequest } from './api'

export function fetchAdminOverview(signal) {
  return apiRequest('/admin/overview', {
    method: 'GET',
    signal,
  })
}

export function fetchAdminUsers(role = 'All', signal) {
  const query = role && role !== 'All' ? `?role=${encodeURIComponent(role)}` : ''
  return apiRequest(`/admin/users${query}`, {
    method: 'GET',
    signal,
  })
}

export function toggleUserActiveStatus(userId, isActive) {
  return apiRequest(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: { isActive },
  })
}

export function fetchAdminJobs(reportedOnly = false, signal) {
  const query = reportedOnly ? '?reportedOnly=true' : ''
  return apiRequest(`/admin/jobs${query}`, {
    method: 'GET',
    signal,
  })
}

export function removeAdminJob(jobId) {
  return apiRequest(`/admin/jobs/${jobId}`, {
    method: 'DELETE',
  })
}
