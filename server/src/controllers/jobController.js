import mongoose from 'mongoose'
import Job, { EXPERIENCE_LEVELS, JOB_TYPES } from '../models/Job.js'

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 6
const MAX_LIMIT = 50

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeSkills(skillsInput) {
  const rawList = Array.isArray(skillsInput)
    ? skillsInput
    : typeof skillsInput === 'string'
      ? skillsInput.split(',')
      : []

  const seen = new Set()
  const cleaned = []

  for (const item of rawList) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      cleaned.push(trimmed)
    }
  }

  return cleaned
}

function parseDeadline(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function isPastCalendarDay(date) {
  const now = new Date()
  const todayUtcStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const targetUtcStart = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  )
  return targetUtcStart < todayUtcStart
}

function validateTextField(value, { label, min, max }) {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  if (!trimmed) {
    return { error: `${label} is required.` }
  }
  if (trimmed.length < min) {
    return { error: `${label} must be at least ${min} characters.` }
  }
  if (trimmed.length > max) {
    return { error: `${label} cannot exceed ${max} characters.` }
  }
  return { value: trimmed }
}

function validateJobPayload(body, { isUpdate = false } = {}) {
  const errors = {}
  const sanitized = {}
  const payload = body || {}

  const textSpecs = [
    { key: 'title', label: 'Job title', min: 3, max: 120 },
    { key: 'company', label: 'Company name', min: 2, max: 100 },
    { key: 'description', label: 'Job description', min: 20, max: 5000 },
    { key: 'location', label: 'Location', min: 2, max: 100 },
    { key: 'salaryRange', label: 'Salary or stipend range', min: 2, max: 100 },
  ]

  for (const spec of textSpecs) {
    if (!isUpdate || spec.key in payload) {
      const result = validateTextField(payload[spec.key], spec)
      if (result.error) {
        errors[spec.key] = result.error
      } else {
        sanitized[spec.key] = result.value
      }
    }
  }

  if (!isUpdate || 'jobType' in payload) {
    const jobType = typeof payload.jobType === 'string' ? payload.jobType.trim() : ''
    if (!jobType) {
      errors.jobType = 'Job type is required.'
    } else if (!JOB_TYPES.includes(jobType)) {
      errors.jobType = `Job type must be one of: ${JOB_TYPES.join(', ')}.`
    } else {
      sanitized.jobType = jobType
    }
  }

  if (!isUpdate || 'experienceLevel' in payload) {
    const experienceLevel =
      typeof payload.experienceLevel === 'string' ? payload.experienceLevel.trim() : ''
    if (!experienceLevel) {
      errors.experienceLevel = 'Experience level is required.'
    } else if (!EXPERIENCE_LEVELS.includes(experienceLevel)) {
      errors.experienceLevel = `Experience level must be one of: ${EXPERIENCE_LEVELS.join(', ')}.`
    } else {
      sanitized.experienceLevel = experienceLevel
    }
  }

  if (!isUpdate || 'requiredSkills' in payload) {
    const skills = normalizeSkills(payload.requiredSkills)
    if (skills.length === 0) {
      errors.requiredSkills = 'At least one required skill is needed.'
    } else if (skills.length > 20) {
      errors.requiredSkills = 'Cannot list more than 20 required skills.'
    } else {
      sanitized.requiredSkills = skills
    }
  }

  if (!isUpdate || 'applicationDeadline' in payload) {
    const parsedDeadline = parseDeadline(payload.applicationDeadline)
    if (!parsedDeadline) {
      errors.applicationDeadline = 'Please provide a valid application deadline date.'
    } else if (!isUpdate && isPastCalendarDay(parsedDeadline)) {
      errors.applicationDeadline = 'Application deadline cannot be in the past.'
    } else {
      sanitized.applicationDeadline = parsedDeadline
    }
  }

  if (isUpdate && Object.keys(sanitized).length === 0 && Object.keys(errors).length === 0) {
    errors.general = 'Provide at least one valid field to update.'
  }

  return { errors, sanitized }
}

function formatJobResponse(job) {
  const recruiterField =
    job.recruiter && typeof job.recruiter === 'object' && job.recruiter._id
      ? {
          id: job.recruiter._id.toString(),
          fullName: job.recruiter.fullName,
        }
      : job.recruiter
        ? job.recruiter.toString()
        : null

  return {
    id: job._id.toString(),
    title: job.title,
    company: job.company,
    description: job.description,
    location: job.location,
    jobType: job.jobType,
    salaryRange: job.salaryRange,
    requiredSkills: job.requiredSkills,
    experienceLevel: job.experienceLevel,
    applicationDeadline: job.applicationDeadline,
    recruiter: recruiterField,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }
}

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

function buildPaginationMeta({ totalJobs, page, limit }) {
  const totalPages = Math.max(1, Math.ceil(totalJobs / limit))
  return {
    totalJobs,
    currentPage: page,
    totalPages,
    limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  }
}

function handleMongooseError(error, res, next) {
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
 * POST /api/v1/jobs
 * Recruiter-only: creates a job owned by req.user.id.
 */
export async function createJob(req, res, next) {
  try {
    const { errors, sanitized } = validateJobPayload(req.body, { isUpdate: false })

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      })
    }

    const createdJob = await Job.create({
      ...sanitized,
      recruiter: req.user.id,
    })

    const populatedJob = await createdJob.populate('recruiter', 'fullName')

    return res.status(201).json({
      success: true,
      message: 'Job posted successfully.',
      job: formatJobResponse(populatedJob),
    })
  } catch (error) {
    return handleMongooseError(error, res, next)
  }
}

/**
 * GET /api/v1/jobs
 * Public: lists jobs with MongoDB filtering and pagination.
 */
export async function getAllJobs(req, res, next) {
  try {
    const { title, q, location, jobType, type, experienceLevel } = req.query
    const filter = {}

    const titleFilter = (title ?? q ?? '').trim()
    if (titleFilter) {
      filter.title = { $regex: escapeRegex(titleFilter), $options: 'i' }
    }

    const locationFilter = (location ?? '').trim()
    if (locationFilter) {
      filter.location = { $regex: escapeRegex(locationFilter), $options: 'i' }
    }

    const rawJobType = (jobType ?? type ?? '').trim()
    if (rawJobType && rawJobType.toLowerCase() !== 'all') {
      const matchedType = JOB_TYPES.find(
        (item) => item.toLowerCase() === rawJobType.toLowerCase(),
      )
      if (!matchedType) {
        return res.status(400).json({
          success: false,
          message: `Invalid jobType filter. Allowed values: ${JOB_TYPES.join(', ')}.`,
        })
      }
      filter.jobType = matchedType
    }

    const rawExperience = (experienceLevel ?? '').trim()
    if (rawExperience && rawExperience.toLowerCase() !== 'all') {
      const matchedExperience = EXPERIENCE_LEVELS.find(
        (item) => item.toLowerCase() === rawExperience.toLowerCase(),
      )
      if (!matchedExperience) {
        return res.status(400).json({
          success: false,
          message: `Invalid experienceLevel filter. Allowed values: ${EXPERIENCE_LEVELS.join(', ')}.`,
        })
      }
      filter.experienceLevel = matchedExperience
    }

    const { page, limit, skip } = parsePagination(req.query)

    const [totalJobs, jobs] = await Promise.all([
      Job.countDocuments(filter),
      Job.find(filter)
        .populate('recruiter', 'fullName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ])

    return res.status(200).json({
      success: true,
      jobs: jobs.map(formatJobResponse),
      pagination: buildPaginationMeta({ totalJobs, page, limit }),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/v1/jobs/my-jobs
 * Recruiter-only: lists jobs created by the authenticated recruiter.
 */
export async function getMyJobs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query)
    const filter = { recruiter: req.user.id }

    const [totalJobs, jobs] = await Promise.all([
      Job.countDocuments(filter),
      Job.find(filter)
        .populate('recruiter', 'fullName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ])

    return res.status(200).json({
      success: true,
      jobs: jobs.map(formatJobResponse),
      pagination: buildPaginationMeta({ totalJobs, page, limit }),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/v1/jobs/:id
 * Public: retrieves a single job by ID.
 */
export async function getJobById(req, res, next) {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.',
      })
    }

    const job = await Job.findById(id).populate('recruiter', 'fullName')
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      })
    }

    return res.status(200).json({
      success: true,
      job: formatJobResponse(job),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * PUT /api/v1/jobs/:id
 * Recruiter-only + ownership check: updates a job owned by req.user.id.
 */
export async function updateJob(req, res, next) {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.',
      })
    }

    const job = await Job.findById(id)
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      })
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update another recruiter’s job.',
      })
    }

    const { errors, sanitized } = validateJobPayload(req.body, { isUpdate: true })
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      })
    }

    Object.assign(job, sanitized)
    await job.save()
    await job.populate('recruiter', 'fullName')

    return res.status(200).json({
      success: true,
      message: 'Job updated successfully.',
      job: formatJobResponse(job),
    })
  } catch (error) {
    return handleMongooseError(error, res, next)
  }
}

/**
 * DELETE /api/v1/jobs/:id
 * Recruiter-only + ownership check: deletes a job owned by req.user.id.
 */
export async function deleteJob(req, res, next) {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.',
      })
    }

    const job = await Job.findById(id)
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      })
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete another recruiter’s job.',
      })
    }

    await job.deleteOne()

    return res.status(200).json({
      success: true,
      message: 'Job deleted successfully.',
    })
  } catch (error) {
    return next(error)
  }
}
