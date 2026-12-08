import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Pencil,
  PlusCircle,
  Trash2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../components/ui/Button'
import FormInput from '../components/ui/FormInput'
import { useAuth } from '../context/useAuth'
import {
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  createJob,
  deleteJob,
  fetchMyJobs,
  updateJob,
} from '../services/jobService'
import {
  formatDisplayDate,
  getJobTypeBadgeClasses,
  toDateInputValue,
} from '../utils/jobFormatters'
import { parseSkillsInput, validateJobForm } from '../utils/jobValidation'

const INITIAL_FORM_STATE = {
  title: '',
  company: '',
  location: '',
  jobType: 'Full-time',
  salaryRange: '',
  requiredSkills: '',
  experienceLevel: 'Entry-level',
  applicationDeadline: '',
  description: '',
}

function RecruiterDashboardPage() {
  const { user } = useAuth()

  const [formData, setFormData] = useState(INITIAL_FORM_STATE)
  const [editingJobId, setEditingJobId] = useState(null)
  const [formErrors, setFormErrors] = useState({})
  const [formFeedback, setFormFeedback] = useState({ type: '', message: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [jobs, setJobs] = useState([])
  const [totalJobs, setTotalJobs] = useState(0)
  const [isLoadingJobs, setIsLoadingJobs] = useState(true)
  const [listError, setListError] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const loadMyJobs = useCallback(async (signal) => {
    try {
      setIsLoadingJobs(true)
      setListError('')
      const data = await fetchMyJobs({ page: 1, limit: 25 }, signal)
      setJobs(data?.jobs || [])
      setTotalJobs(data?.pagination?.totalJobs || 0)
    } catch (error) {
      if (error.name !== 'AbortError') {
        setListError(error.message || 'Could not load your posted jobs.')
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoadingJobs(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function initializeJobs() {
      try {
        setIsLoadingJobs(true)
        setListError('')
        const data = await fetchMyJobs({ page: 1, limit: 25 }, controller.signal)
        setJobs(data?.jobs || [])
        setTotalJobs(data?.pagination?.totalJobs || 0)
      } catch (error) {
        if (error.name !== 'AbortError') {
          setListError(error.message || 'Could not load your posted jobs.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingJobs(false)
        }
      }
    }

    initializeJobs()
    return () => controller.abort()
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))

    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }))
    }

    if (formFeedback.message) {
      setFormFeedback({ type: '', message: '' })
    }
  }

  const handleCancelEdit = () => {
    setEditingJobId(null)
    setFormData(INITIAL_FORM_STATE)
    setFormErrors({})
    setFormFeedback({ type: '', message: '' })
  }

  const handleStartEdit = (job) => {
    setEditingJobId(job.id)
    setFormData({
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      jobType: job.jobType || 'Full-time',
      salaryRange: job.salaryRange || '',
      requiredSkills: (job.requiredSkills || []).join(', '),
      experienceLevel: job.experienceLevel || 'Entry-level',
      applicationDeadline: toDateInputValue(job.applicationDeadline),
      description: job.description || '',
    })
    setFormErrors({})
    setFormFeedback({ type: '', message: '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validateJobForm(formData, {
      isEditing: Boolean(editingJobId),
    })
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors)
      setFormFeedback({ type: '', message: '' })
      return
    }

    const payload = {
      title: formData.title.trim(),
      company: formData.company.trim(),
      location: formData.location.trim(),
      jobType: formData.jobType,
      salaryRange: formData.salaryRange.trim(),
      requiredSkills: parseSkillsInput(formData.requiredSkills),
      experienceLevel: formData.experienceLevel,
      applicationDeadline: formData.applicationDeadline,
      description: formData.description.trim(),
    }

    setIsSubmitting(true)
    setFormErrors({})
    setFormFeedback({ type: '', message: '' })

    try {
      if (editingJobId) {
        const response = await updateJob(editingJobId, payload)
        setFormFeedback({
          type: 'success',
          message: response?.message || 'Job updated successfully.',
        })
        setEditingJobId(null)
      } else {
        const response = await createJob(payload)
        setFormFeedback({
          type: 'success',
          message: response?.message || 'Job posted successfully.',
        })
      }

      setFormData(INITIAL_FORM_STATE)
      await loadMyJobs()
    } catch (error) {
      if (error.errors) {
        setFormErrors(error.errors)
      }
      setFormFeedback({
        type: 'error',
        message: error.message || 'Unable to save job posting.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteJob = async (jobId) => {
    setDeletingId(jobId)
    setFormFeedback({ type: '', message: '' })

    try {
      const response = await deleteJob(jobId)
      if (editingJobId === jobId) {
        handleCancelEdit()
      }
      setConfirmDeleteId(null)
      setFormFeedback({
        type: 'success',
        message: response?.message || 'Job deleted successfully.',
      })
      await loadMyJobs()
    } catch (error) {
      setFormFeedback({
        type: 'error',
        message: error.message || 'Failed to delete job posting.',
      })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Recruiter Workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Welcome, {user?.fullName || 'Recruiter'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Publish new roles, update job requirements, and manage your active
            listings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm">
            <span className="text-slate-500">Active listings: </span>
            <span className="font-bold text-slate-900">{totalJobs}</span>
          </div>
          <Link
            to="/jobs"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            View Public Board
          </Link>
        </div>
      </div>

      {formFeedback.message && (
        <div
          role={formFeedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-6 flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
            formFeedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {formFeedback.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span>{formFeedback.message}</span>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Post / Edit Job Form */}
        <section className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
                {editingJobId ? (
                  <>
                    <Pencil className="h-5 w-5 text-indigo-600" />
                    Edit Job Posting
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-5 w-5 text-indigo-600" />
                    Post a New Job
                  </>
                )}
              </h2>

              {editingJobId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <FormInput
                id="job-title"
                name="title"
                label="Job title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Junior Full-Stack Developer"
                error={formErrors.title}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  id="job-company"
                  name="company"
                  label="Company name"
                  value={formData.company}
                  onChange={handleChange}
                  placeholder="e.g. CloudPulse Labs"
                  error={formErrors.company}
                />

                <FormInput
                  id="job-location"
                  name="location"
                  label="Location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. Bengaluru or Remote"
                  error={formErrors.location}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="job-type"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Job type
                  </label>
                  <select
                    id="job-type"
                    name="jobType"
                    value={formData.jobType}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  >
                    {JOB_TYPES.map((typeOption) => (
                      <option key={typeOption} value={typeOption}>
                        {typeOption}
                      </option>
                    ))}
                  </select>
                  {formErrors.jobType && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {formErrors.jobType}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="job-experience"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Experience level
                  </label>
                  <select
                    id="job-experience"
                    name="experienceLevel"
                    value={formData.experienceLevel}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  >
                    {EXPERIENCE_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                  {formErrors.experienceLevel && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {formErrors.experienceLevel}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  id="job-salary"
                  name="salaryRange"
                  label="Salary or stipend range"
                  value={formData.salaryRange}
                  onChange={handleChange}
                  placeholder="e.g. ₹8 – ₹12 LPA"
                  error={formErrors.salaryRange}
                />

                <FormInput
                  id="job-deadline"
                  name="applicationDeadline"
                  type="date"
                  label="Application deadline"
                  value={formData.applicationDeadline}
                  onChange={handleChange}
                  error={formErrors.applicationDeadline}
                />
              </div>

              <FormInput
                id="job-skills"
                name="requiredSkills"
                label="Required skills"
                value={formData.requiredSkills}
                onChange={handleChange}
                placeholder="React, Node.js, MongoDB"
                hint="Separate multiple skills with commas."
                error={formErrors.requiredSkills}
              />

              <div>
                <label
                  htmlFor="job-description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Job description
                </label>
                <textarea
                  id="job-description"
                  name="description"
                  rows={5}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe responsibilities, qualifications, and team culture (at least 20 characters)..."
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                    formErrors.description
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-100'
                      : 'border-slate-300 bg-white focus:border-indigo-500 focus:ring-indigo-100'
                  }`}
                />
                {formErrors.description && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                    {formErrors.description}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                fullWidth
                isLoading={isSubmitting}
                loadingText={editingJobId ? 'Saving changes...' : 'Publishing job...'}
              >
                {editingJobId ? 'Save Changes' : 'Publish Job'}
              </Button>
            </form>
          </div>
        </section>

        {/* Recruiter's Posted Jobs */}
        <section className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Your Posted Jobs</h2>
            <p className="mt-1 text-sm text-slate-600">
              Only jobs created by your recruiter account appear here.
            </p>

            {isLoadingJobs ? (
              <div className="mt-6 space-y-4">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
                  />
                ))}
              </div>
            ) : listError ? (
              <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
                <p className="text-sm text-rose-700">{listError}</p>
                <button
                  type="button"
                  onClick={() => loadMyJobs()}
                  className="mt-3 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Retry
                </button>
              </div>
            ) : jobs.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
                <BriefcaseBusiness className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  You haven&apos;t posted any jobs yet
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Fill out the form on the left to publish your first opening.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {jobs.map((job) => (
                  <article
                    key={job.id}
                    className={`rounded-xl border p-5 transition ${
                      editingJobId === job.id
                        ? 'border-indigo-400 bg-indigo-50/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {job.title}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getJobTypeBadgeClasses(
                              job.jobType,
                            )}`}
                          >
                            {job.jobType}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-600">
                          {job.company} &bull; {job.salaryRange}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/jobs/${job.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(job)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        {confirmDeleteId === job.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === job.id}
                              onClick={() => handleDeleteJob(job.id)}
                              className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                            >
                              {deletingId === job.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(job.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {job.location}
                      </span>
                      <span>Level: {job.experienceLevel}</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Deadline: {formatDisplayDate(job.applicationDeadline)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

export default RecruiterDashboardPage
