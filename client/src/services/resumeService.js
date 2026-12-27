import { ApiError } from './api'

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
).replace(/\/$/, '')

export async function uploadResumePdf(file) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/resumes/upload`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': file.name || 'resume.pdf',
      },
      body: file,
    })
  } catch {
    throw new ApiError(
      'Unable to reach the HireConnect server. Please verify the backend is running.',
      0,
    )
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Upload failed with status ${response.status}.`,
      response.status,
      data?.errors || null,
      data,
    )
  }

  return data
}
