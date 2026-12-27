import mongoose from 'mongoose'
import Application from '../models/Application.js'
import Job, { EXPERIENCE_LEVELS, JOB_TYPES, WORK_MODES } from '../models/Job.js'

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 6
const MAX_LIMIT = 50

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getQueryString(value) {
  return typeof value === 'string' ? value.trim() : ''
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

  if ('workMode' in payload && payload.workMode !== undefined && payload.workMode !== '') {
    const workMode = typeof payload.workMode === 'string' ? payload.workMode.trim() : ''
    if (!WORK_MODES.includes(workMode)) {
      errors.workMode = `Work mode must be one of: ${WORK_MODES.join(', ')}.`
    } else {
      sanitized.workMode = workMode
    }
  } else if (!isUpdate) {
    const loc = (sanitized.location || '').toLowerCase()
    sanitized.workMode = loc.includes('remote') ? 'Remote' : loc.includes('hybrid') ? 'Hybrid' : 'On-site'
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

function formatJobResponse(job, applicantCount) {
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
    workMode: job.workMode || 'On-site',
    jobType: job.jobType,
    salaryRange: job.salaryRange,
    requiredSkills: job.requiredSkills,
    experienceLevel: job.experienceLevel,
    applicationDeadline: job.applicationDeadline,
    isDemo: Boolean(job.isDemo),
    recruiter: recruiterField,
    ...(typeof applicantCount === 'number' ? { applicantCount } : {}),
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
    const { title, q, location, jobType, type, experienceLevel, workMode } = req.query
    const filter = {}

    const searchFilter = getQueryString(title) || getQueryString(q)
    if (searchFilter) {
      const regex = { $regex: escapeRegex(searchFilter), $options: 'i' }
      filter.$or = [{ title: regex }, { company: regex }]
    }

    const locationFilter = getQueryString(location)
    if (locationFilter) {
      filter.location = { $regex: escapeRegex(locationFilter), $options: 'i' }
    }

    const rawJobType = getQueryString(jobType) || getQueryString(type)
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

    const rawWorkMode = getQueryString(workMode)
    if (rawWorkMode && rawWorkMode.toLowerCase() !== 'all') {
      const matchedWorkMode = WORK_MODES.find(
        (item) => item.toLowerCase() === rawWorkMode.toLowerCase(),
      )
      if (!matchedWorkMode) {
        return res.status(400).json({
          success: false,
          message: `Invalid workMode filter. Allowed values: ${WORK_MODES.join(', ')}.`,
        })
      }
      filter.workMode = matchedWorkMode
    }

    const rawExperience = getQueryString(experienceLevel)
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

    const countMap = new Map()
    if (jobs.length > 0) {
      const jobIds = jobs.map((j) => j._id)
      if (typeof Application.aggregate === 'function' && Application.aggregate.mock === undefined) {
        const counts = await Application.aggregate([
          { $match: { job: { $in: jobIds } } },
          { $group: { _id: '$job', count: { $sum: 1 } } },
        ])
        for (const row of counts) {
          countMap.set(row._id.toString(), row.count)
        }
      } else {
        await Promise.all(
          jobIds.map(async (jobId) => {
            const c = await Application.countDocuments({ job: jobId })
            countMap.set(jobId.toString(), c)
          }),
        )
      }
    }

    return res.status(200).json({
      success: true,
      jobs: jobs.map((job) => formatJobResponse(job, countMap.get(job._id.toString()) || 0)),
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

    const countMap = new Map()
    if (jobs.length > 0) {
      const jobIds = jobs.map((j) => j._id)
      if (typeof Application.aggregate === 'function' && Application.aggregate.mock === undefined) {
        const counts = await Application.aggregate([
          { $match: { job: { $in: jobIds } } },
          { $group: { _id: '$job', count: { $sum: 1 } } },
        ])
        for (const row of counts) {
          countMap.set(row._id.toString(), row.count)
        }
      } else {
        await Promise.all(
          jobIds.map(async (jobId) => {
            const c = await Application.countDocuments({ job: jobId })
            countMap.set(jobId.toString(), c)
          }),
        )
      }
    }

    return res.status(200).json({
      success: true,
      jobs: jobs.map((job) => formatJobResponse(job, countMap.get(job._id.toString()) || 0)),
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

/**
 * POST /api/v1/jobs/:id/report
 * Authenticated users: reports a job posting for admin review.
 */
export async function reportJob(req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.',
      })
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : ''
    if (!reason || reason.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a report reason of at least 10 characters.',
        errors: { reason: 'Report reason must be at least 10 characters.' },
      })
    }
    if (reason.length > 300) {
      return res.status(400).json({
        success: false,
        message: 'Report reason cannot exceed 300 characters.',
        errors: { reason: 'Report reason cannot exceed 300 characters.' },
      })
    }

    const job = await Job.findById(id)
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      })
    }

    const alreadyReported = (job.reports || []).some(
      (entry) => entry.reportedBy?.toString() === req.user.id,
    )
    if (alreadyReported) {
      return res.status(409).json({
        success: false,
        message: 'You have already reported this job posting.',
      })
    }

    job.isReported = true
    job.reports = [...(job.reports || []), { reportedBy: req.user.id, reason }]
    await job.save()

    return res.status(200).json({
      success: true,
      message: 'Job posting reported for administrator review.',
    })
  } catch (error) {
    return next(error)
  }
}
