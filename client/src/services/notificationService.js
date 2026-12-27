import { apiRequest } from './api'

export function fetchNotifications(signal) {
  return apiRequest('/notifications', {
    method: 'GET',
    signal,
  })
}

export function markNotificationRead(id) {
  return apiRequest(`/notifications/${id}/read`, {
    method: 'PATCH',
  })
}

export function markAllNotificationsRead() {
  return apiRequest('/notifications/read-all', {
    method: 'PATCH',
  })
}
