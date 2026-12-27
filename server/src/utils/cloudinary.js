import crypto from 'node:crypto'

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim(),
  )
}

/**
 * Signs and uploads a validated PDF buffer to Cloudinary using native fetch & crypto.
 */
export async function uploadPdfToCloudinary(fileBuffer, { fileName, userId }) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()

  if (!cloudName || !apiKey || !apiSecret) {
    const error = new Error('Cloudinary credentials are not configured.')
    error.code = 'STORAGE_NOT_CONFIGURED'
    throw error
  }

  const timestamp = Math.floor(Date.now() / 1000)
  const folder = 'hireconnect/resumes'
  const safeBase = fileName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'resume'
  const publicId = `resume_${userId}_${timestamp}_${safeBase}`

  const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex')

  const formData = new FormData()
  formData.append(
    'file',
    new Blob([fileBuffer], { type: 'application/pdf' }),
    `${safeBase}.pdf`,
  )
  formData.append('api_key', apiKey)
  formData.append('timestamp', String(timestamp))
  formData.append('folder', folder)
  formData.append('public_id', publicId)
  formData.append('signature', signature)

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/raw/upload`,
    {
      method: 'POST',
      body: formData,
    },
  )

  const data = await response.json()
  if (!response.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || 'Cloudinary upload failed.')
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
  }
}
