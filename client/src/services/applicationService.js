import { apiRequest } from './api'

export const APPLICATION_STATUSES = [
  'Applied',
  'Reviewed',
  'Shortlisted',
  'Rejected',
  'Selected',
]

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value))
    }
  }
  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

export function applyToJob(jobId, payload) {
  return apiRequest(`/applications/${jobId}`, {
    method: 'POST',
    body: payload,
  })
}

export function fetchMyApplications(params = {}, signal) {
  return apiRequest(`/applications/my-applications${buildQueryString(params)}`, {
    method: 'GET',
    signal,
  })
}

export function fetchJobApplicants(jobId, params = {}, signal) {
  return apiRequest(`/applications/job/${jobId}${buildQueryString(params)}`, {
    method: 'GET',
    signal,
  })
}

export function updateApplicationStatus(applicationId, status) {
  return apiRequest(`/applications/${applicationId}/status`, {
    method: 'PATCH',
    body: { status },
  })
}
