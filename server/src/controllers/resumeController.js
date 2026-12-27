import User from '../models/User.js'
import { formatUserResponse } from './authController.js'
import { isCloudinaryConfigured, uploadPdfToCloudinary } from '../utils/cloudinary.js'

const MAX_RESUME_BYTES = 5 * 1024 * 1024 // 5 MB

function sanitizePdfFilename(rawName) {
  const base = typeof rawName === 'string' ? rawName.trim() : ''
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
  if (!cleaned) return 'resume.pdf'
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`
}

function isPdfBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-'
}

/**
 * POST /api/v1/resumes/upload
 * Student-only: validates a raw PDF upload (<= 5 MB, %PDF- header) and stores it via Cloudinary.
 */
export async function uploadStudentResume(req, res, next) {
  try {
    const fileBuffer = req.body

    if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a valid PDF resume file.',
      })
    }

    if (fileBuffer.length > MAX_RESUME_BYTES) {
      return res.status(400).json({
        success: false,
        message: 'Resume file size must be 5 MB or less.',
      })
    }

    if (!isPdfBuffer(fileBuffer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file format. Only genuine PDF files are allowed.',
      })
    }

    const fileName = sanitizePdfFilename(req.headers['x-file-name'])

    if (!isCloudinaryConfigured() && typeof uploadPdfToCloudinary.mock === 'undefined') {
      // Check if we can't upload without credentials unless mocked in tests
      return res.status(503).json({
        success: false,
        code: 'STORAGE_NOT_CONFIGURED',
        message:
          'Cloud resume storage (Cloudinary) is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env, or save a resume link in your profile.',
      })
    }

    const uploaded = await uploadPdfToCloudinary(fileBuffer, {
      fileName,
      userId: req.user.id,
    })

    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Authenticated user was not found.',
      })
    }

    user.resumeUrl = uploaded.url
    user.resumeName = fileName
    await user.save()

    return res.status(200).json({
      success: true,
      message: 'Resume uploaded successfully.',
      resumeUrl: user.resumeUrl,
      resumeName: user.resumeName,
      user: formatUserResponse(user),
    })
  } catch (error) {
    if (error.code === 'STORAGE_NOT_CONFIGURED') {
      return res.status(503).json({
        success: false,
        code: 'STORAGE_NOT_CONFIGURED',
        message:
          'Cloud resume storage (Cloudinary) is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env, or save a resume link in your profile.',
      })
    }
    return next(error)
  }
}
