import mongoose from 'mongoose'

export const JOB_TYPES = ['Full-time', 'Part-time', 'Internship']
export const WORK_MODES = ['On-site', 'Remote', 'Hybrid']
export const EXPERIENCE_LEVELS = [
  'Fresher',
  'Entry-level',
  'Mid-level',
  'Senior-level',
]

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [3, 'Job title must be at least 3 characters'],
      maxlength: [120, 'Job title cannot exceed 120 characters'],
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [20, 'Job description must be at least 20 characters'],
      maxlength: [5000, 'Job description cannot exceed 5000 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [100, 'Location cannot exceed 100 characters'],
    },
    jobType: {
      type: String,
      required: [true, 'Job type is required'],
      enum: {
        values: JOB_TYPES,
        message: 'Job type must be Full-time, Part-time, or Internship',
      },
    },
    workMode: {
      type: String,
      enum: {
        values: WORK_MODES,
        message: 'Work mode must be On-site, Remote, or Hybrid',
      },
      default: 'On-site',
    },
    salaryRange: {
      type: String,
      required: [true, 'Salary or stipend range is required'],
      trim: true,
      minlength: [2, 'Salary or stipend range must be at least 2 characters'],
      maxlength: [100, 'Salary or stipend range cannot exceed 100 characters'],
    },
    requiredSkills: {
      type: [String],
      required: [true, 'At least one required skill is needed'],
      validate: {
        validator: (skills) =>
          Array.isArray(skills) &&
          skills.length >= 1 &&
          skills.length <= 20 &&
          skills.every((skill) => typeof skill === 'string' && skill.trim().length > 0),
        message: 'Provide between 1 and 20 valid required skills',
      },
    },
    experienceLevel: {
      type: String,
      required: [true, 'Experience level is required'],
      enum: {
        values: EXPERIENCE_LEVELS,
        message:
          'Experience level must be Fresher, Entry-level, Mid-level, or Senior-level',
      },
    },
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recruiter ID is required'],
      index: true,
    },
    isReported: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
    reports: [
      {
        reportedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        reason: {
          type: String,
          required: true,
          trim: true,
          maxlength: 300,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  },
)

jobSchema.index({ createdAt: -1 })
jobSchema.index({ jobType: 1, experienceLevel: 1 })

const Job = mongoose.model('Job', jobSchema)

export default Job
