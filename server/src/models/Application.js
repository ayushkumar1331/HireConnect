import mongoose from 'mongoose'

export const APPLICATION_STATUSES = [
  'Applied',
  'Reviewed',
  'Shortlisted',
  'Rejected',
  'Selected',
]

const applicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student ID is required'],
      index: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job ID is required'],
      index: true,
    },
    coverLetter: {
      type: String,
      required: [true, 'Cover letter is required'],
      trim: true,
      minlength: [20, 'Cover letter must be at least 20 characters'],
      maxlength: [3000, 'Cover letter cannot exceed 3000 characters'],
    },
    resumeUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Resume URL cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
      },
      default: 'Applied',
      required: true,
    },
  },
  {
    timestamps: true,
  },
)

// Prevent a student from applying to the same job more than once at the DB level.
applicationSchema.index({ student: 1, job: 1 }, { unique: true })
applicationSchema.index({ student: 1, createdAt: -1 })
applicationSchema.index({ job: 1, createdAt: -1 })

const Application = mongoose.model('Application', applicationSchema)

export default Application
