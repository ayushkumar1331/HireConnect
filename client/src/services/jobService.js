import { apiRequest } from './api'

export const JOB_TYPES = ['Full-time', 'Part-time', 'Internship']
export const WORK_MODES = ['On-site', 'Remote', 'Hybrid']
export const EXPERIENCE_LEVELS = [
  'Fresher',
  'Entry-level',
  'Mid-level',
  'Senior-level',
]

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      searchParams.set(key, String(value))
    }
  }
  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

export function fetchJobs(params = {}, signal) {
  return apiRequest(`/jobs${buildQueryString(params)}`, {
    method: 'GET',
    signal,
  })
}

export function fetchMyJobs(params = {}, signal) {
  return apiRequest(`/jobs/my-jobs${buildQueryString(params)}`, {
    method: 'GET',
    signal,
  })
}

export function fetchJobById(id, signal) {
  return apiRequest(`/jobs/${id}`, {
    method: 'GET',
    signal,
  })
}

export function createJob(payload) {
  return apiRequest('/jobs', {
    method: 'POST',
    body: payload,
  })
}

export function updateJob(id, payload) {
  return apiRequest(`/jobs/${id}`, {
    method: 'PUT',
    body: payload,
  })
}

export function deleteJob(id) {
  return apiRequest(`/jobs/${id}`, {
    method: 'DELETE',
  })
}

export function reportJob(id, reason) {
  return apiRequest(`/jobs/${id}/report`, {
    method: 'POST',
    body: { reason },
  })
}
