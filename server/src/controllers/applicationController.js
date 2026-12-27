import mongoose from 'mongoose'
import Application, { APPLICATION_STATUSES } from '../models/Application.js'
import Job from '../models/Job.js'
import User from '../models/User.js'
import { createNotificationSafe } from './notificationController.js'

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50
const MIN_COVER_LETTER_LENGTH = 20
const MAX_COVER_LETTER_LENGTH = 3000
const MAX_RESUME_URL_LENGTH = 500
const HTTP_URL_PATTERN = /^https?:\/\/.+/i

function parsePagination(query) {
  const parsedPage = Number.parseInt(query.page, 10)
  const parsedLimit = Number.parseInt(query.limit, 10)

  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : DEFAULT_PAGE
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, MAX_LIMIT)
      : DEFAULT_LIMIT

  return { page, limit, skip: (page - 1) * limit }
}

function buildPaginationMeta({ totalApplications, page, limit }) {
  const totalPages = Math.max(1, Math.ceil(totalApplications / limit))
  return {
    totalApplications,
    currentPage: page,
    totalPages,
    limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  }
}

function isPastCalendarDay(date) {
  if (!date) return false
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return false

  const now = new Date()
  const todayUtcStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const targetUtcStart = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate(),
  )
  return targetUtcStart < todayUtcStart
}

function validateApplicationPayload(body) {
  const errors = {}
  const payload = body || {}

  const coverLetter = typeof payload.coverLetter === 'string' ? payload.coverLetter.trim() : ''
  if (!coverLetter) {
    errors.coverLetter = 'Cover letter is required.'
  } else if (coverLetter.length < MIN_COVER_LETTER_LENGTH) {
    errors.coverLetter = `Cover letter must be at least ${MIN_COVER_LETTER_LENGTH} characters.`
  } else if (coverLetter.length > MAX_COVER_LETTER_LENGTH) {
    errors.coverLetter = `Cover letter cannot exceed ${MAX_COVER_LETTER_LENGTH} characters.`
  }

  let resumeUrl = ''
  if (payload.resumeUrl !== undefined && payload.resumeUrl !== null) {
    if (typeof payload.resumeUrl !== 'string') {
      errors.resumeUrl = 'Resume URL must be a valid text link.'
    } else {
      resumeUrl = payload.resumeUrl.trim()
      if (resumeUrl.length > MAX_RESUME_URL_LENGTH) {
        errors.resumeUrl = `Resume URL cannot exceed ${MAX_RESUME_URL_LENGTH} characters.`
      } else if (resumeUrl && !HTTP_URL_PATTERN.test(resumeUrl)) {
        errors.resumeUrl = 'Resume URL must start with http:// or https://.'
      }
    }
  }

  return {
    errors,
    sanitized: {
      coverLetter,
      resumeUrl,
    },
  }
}

function formatStudentSummary(student) {
  if (!student) return null
  if (typeof student === 'object' && student._id) {
    return {
      id: student._id.toString(),
      fullName: student.fullName,
      email: student.email,
      role: student.role,
    }
  }
  return student.toString()
}

function formatJobSummary(job) {
  if (!job) return null
  if (typeof job === 'object' && job._id) {
    return {
      id: job._id.toString(),
      title: job.title,
      company: job.company,
      location: job.location,
      jobType: job.jobType,
      salaryRange: job.salaryRange,
      experienceLevel: job.experienceLevel,
      applicationDeadline: job.applicationDeadline,
      createdAt: job.createdAt,
    }
  }
  return job.toString()
}

function formatApplicationResponse(application) {
  return {
    id: application._id.toString(),
    student: formatStudentSummary(application.student),
    job: formatJobSummary(application.job),
    coverLetter: application.coverLetter,
    resumeUrl: application.resumeUrl || '',
    status: application.status,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  }
}

function handleMongooseError(error, res, next) {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'You have already applied for this job.',
    })
  }

  if (error.name === 'ValidationError') {
    const fieldErrors = {}
    for (const [field, detail] of Object.entries(error.errors)) {
      fieldErrors[field] = detail.message
    }
    return res.status(400).json({
      success: false,
      message: Object.values(fieldErrors)[0] || 'Validation failed.',
      errors: fieldErrors,
    })
  }

  return next(error)
}

/**
 * POST /api/v1/applications/:jobId
 * Student-only: submits an application for a job using req.user.id.
 */
export async function applyForJob(req, res, next) {
  try {
    const { jobId } = req.params

    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.',
      })
    }

    const job = await Job.findById(jobId)
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      })
    }

    if (isPastCalendarDay(job.applicationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Applications for this job have closed.',
      })
    }

    const { errors, sanitized } = validateApplicationPayload(req.body)
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      })
    }

    const existingApplication = await Application.findOne({
      student: req.user.id,
      job: job._id,
    })
    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: 'You have already applied for this job.',
      })
    }

    let resolvedResumeUrl = sanitized.resumeUrl
    if (!resolvedResumeUrl) {
      const studentDoc = await User.findById(req.user.id)
      if (studentDoc?.resumeUrl) {
        resolvedResumeUrl = studentDoc.resumeUrl
      }
    }

    const createdApplication = await Application.create({
      student: req.user.id,
      job: job._id,
      coverLetter: sanitized.coverLetter,
      resumeUrl: resolvedResumeUrl,
      status: 'Applied',
    })

    await createdApplication.populate([
      { path: 'student', select: 'fullName email role' },
      {
        path: 'job',
        select:
          'title company location jobType salaryRange experienceLevel applicationDeadline createdAt',
      },
    ])

    const applicantName = createdApplication.student?.fullName || 'A student'
    await Promise.all([
      createNotificationSafe({
        recipient: req.user.id,
        type: 'APPLICATION_SUBMITTED',
        title: 'Application submitted',
        message: `You applied for ${job.title} at ${job.company}.`,
        link: '/student/dashboard',
      }),
      createNotificationSafe({
        recipient: job.recruiter.toString(),
        type: 'NEW_APPLICATION',
        title: 'New job application',
        message: `${applicantName} applied for ${job.title}.`,
        link: '/recruiter/dashboard',
      }),
    ])

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      application: formatApplicationResponse(createdApplication),
    })
  } catch (error) {
    return handleMongooseError(error, res, next)
  }
}

/**
 * GET /api/v1/applications/my-applications
 * Student-only: lists applications owned by req.user.id with job details.
 */
export async function getMyApplications(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query)
    const filter = { student: req.user.id }

    const [totalApplications, applications] = await Promise.all([
      Application.countDocuments(filter),
      Application.find(filter)
        .populate(
          'job',
          'title company location jobType salaryRange experienceLevel applicationDeadline createdAt',
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ])

    return res.status(200).json({
      success: true,
      applications: applications.map(formatApplicationResponse),
      pagination: buildPaginationMeta({ totalApplications, page, limit }),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/v1/applications/job/:jobId
 * Recruiter-only + ownership check: returns applicants safely without sensitive user fields.
 */
export async function getJobApplicants(req, res, next) {
  try {
    const { jobId } = req.params

    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.',
      })
    }

    const job = await Job.findById(jobId)
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      })
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view applicants for another recruiter’s job.',
      })
    }

    const { page, limit, skip } = parsePagination(req.query)
    const filter = { job: job._id }

    const [totalApplications, applications] = await Promise.all([
      Application.countDocuments(filter),
      Application.find(filter)
        .populate('student', 'fullName email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ])

    return res.status(200).json({
      success: true,
      job: {
        id: job._id.toString(),
        title: job.title,
        company: job.company,
      },
      applications: applications.map(formatApplicationResponse),
      pagination: buildPaginationMeta({ totalApplications, page, limit }),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/v1/applications/:applicationId/status
 * Recruiter-only + job ownership check: updates application status.
 */
export async function updateApplicationStatus(req, res, next) {
  try {
    const { applicationId } = req.params

    if (!mongoose.isValidObjectId(applicationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID format.',
      })
    }

    const rawStatus = req.body?.status
    const nextStatus = typeof rawStatus === 'string' ? rawStatus.trim() : ''
    if (!nextStatus || !APPLICATION_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`,
        errors: {
          status: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`,
        },
      })
    }

    const application = await Application.findById(applicationId)
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.',
      })
    }

    const job = await Job.findById(application.job)
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Related job posting not found.',
      })
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update applications for another recruiter’s job.',
      })
    }

    application.status = nextStatus
    await application.save()

    await application.populate([
      { path: 'student', select: 'fullName email role' },
      {
        path: 'job',
        select:
          'title company location jobType salaryRange experienceLevel applicationDeadline createdAt',
      },
    ])

    const studentRecipientId =
      application.student?._id?.toString() || application.student?.toString()
    if (studentRecipientId) {
      await createNotificationSafe({
        recipient: studentRecipientId,
        type: 'STATUS_UPDATED',
        title: 'Application status updated',
        message: `Your application for ${job.title} at ${job.company} is now ${application.status}.`,
        link: '/student/dashboard',
      })
    }

    return res.status(200).json({
      success: true,
      message: `Application status updated to ${application.status}.`,
      application: formatApplicationResponse(application),
    })
  } catch (error) {
    return handleMongooseError(error, res, next)
  }
}
