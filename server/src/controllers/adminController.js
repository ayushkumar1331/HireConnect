import mongoose from 'mongoose'
import Application from '../models/Application.js'
import Job from '../models/Job.js'
import User from '../models/User.js'
import { formatUserResponse } from './authController.js'

/**
 * GET /api/v1/admin/overview
 * Admin-only: platform totals and recent activity.
 */
export async function getAdminOverview(req, res, next) {
  try {
    const [
      totalStudents,
      totalRecruiters,
      totalJobs,
      totalApplications,
      reportedJobsCount,
      recentUsers,
      recentJobs,
      recentApplications,
    ] = await Promise.all([
      User.countDocuments({ role: 'Student' }),
      User.countDocuments({ role: 'Recruiter' }),
      Job.countDocuments({}),
      Application.countDocuments({}),
      Job.countDocuments({ isReported: true }),
      User.find({}).sort({ createdAt: -1 }).limit(5),
      Job.find({}).populate('recruiter', 'fullName email').sort({ createdAt: -1 }).limit(5),
      Application.find({})
        .populate('student', 'fullName email')
        .populate('job', 'title company')
        .sort({ createdAt: -1 })
        .limit(5),
    ])

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalRecruiters,
        totalJobs,
        totalApplications,
        reportedJobsCount,
      },
      activity: {
        recentUsers: recentUsers.map(formatUserResponse),
        recentJobs: recentJobs.map((job) => ({
          id: job._id.toString(),
          title: job.title,
          company: job.company,
          isReported: Boolean(job.isReported),
          reportCount: Array.isArray(job.reports) ? job.reports.length : 0,
          createdAt: job.createdAt,
        })),
        recentApplications: recentApplications.map((appItem) => ({
          id: appItem._id.toString(),
          status: appItem.status,
          studentName: appItem.student?.fullName || 'Student',
          jobTitle: appItem.job?.title || 'Job removed',
          company: appItem.job?.company || '',
          createdAt: appItem.createdAt,
        })),
      },
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/v1/admin/users
 * Admin-only: lists users safely without passwords.
 */
export async function getAllUsersAdmin(req, res, next) {
  try {
    const filter = {}
    const roleFilter = typeof req.query.role === 'string' ? req.query.role.trim() : ''
    if (roleFilter && roleFilter !== 'All') {
      filter.role = roleFilter
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).limit(50)

    return res.status(200).json({
      success: true,
      users: users.map(formatUserResponse),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/v1/admin/users/:userId/status
 * Admin-only: activates or suspends a user account (cannot suspend own admin account).
 */
export async function toggleUserActiveStatus(req, res, next) {
  try {
    const { userId } = req.params
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format.',
      })
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own administrator account.',
      })
    }

    const user = await User.findById(userId)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      })
    }

    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !(user.isActive !== false)
    user.isActive = nextActive
    await user.save()

    return res.status(200).json({
      success: true,
      message: `User account ${nextActive ? 'activated' : 'suspended'} successfully.`,
      user: formatUserResponse(user),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/v1/admin/jobs
 * Admin-only: lists jobs, optionally filtering for reported postings.
 */
export async function getAllJobsAdmin(req, res, next) {
  try {
    const reportedOnly = req.query.reportedOnly === 'true'
    const filter = reportedOnly ? { isReported: true } : {}

    const jobs = await Job.find(filter)
      .populate('recruiter', 'fullName email')
      .sort({ isReported: -1, createdAt: -1 })
      .limit(50)

    return res.status(200).json({
      success: true,
      jobs: jobs.map((job) => ({
        id: job._id.toString(),
        title: job.title,
        company: job.company,
        location: job.location,
        jobType: job.jobType,
        workMode: job.workMode || 'On-site',
        isReported: Boolean(job.isReported),
        reports: (job.reports || []).map((r) => ({
          reason: r.reason,
          createdAt: r.createdAt,
        })),
        recruiter:
          job.recruiter && typeof job.recruiter === 'object' && job.recruiter._id
            ? {
                id: job.recruiter._id.toString(),
                fullName: job.recruiter.fullName,
                email: job.recruiter.email,
              }
            : null,
        createdAt: job.createdAt,
      })),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * DELETE /api/v1/admin/jobs/:jobId
 * Admin-only: removes inappropriate job postings and cleans up related applications.
 */
export async function removeJobAdmin(req, res, next) {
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

    await Promise.all([
      Application.deleteMany({ job: job._id }),
      job.deleteOne(),
    ])

    return res.status(200).json({
      success: true,
      message: 'Inappropriate job posting removed successfully.',
    })
  } catch (error) {
    return next(error)
  }
}
