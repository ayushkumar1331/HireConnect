import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  PlusCircle,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import FormInput from '../components/ui/FormInput'
import { useAuth } from '../context/useAuth'
import {
  APPLICATION_STATUSES,
  fetchJobApplicants,
  updateApplicationStatus,
} from '../services/applicationService'
import {
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  WORK_MODES,
  createJob,
  deleteJob,
  fetchMyJobs,
  updateJob,
} from '../services/jobService'
import {
  formatDisplayDate,
  getApplicationStatusBadgeClasses,
  getJobTypeBadgeClasses,
  toDateInputValue,
} from '../utils/jobFormatters'
import { parseSkillsInput, validateJobForm } from '../utils/jobValidation'

const INITIAL_FORM_STATE = {
  title: '',
  company: '',
  location: '',
  workMode: 'On-site',
  jobType: 'Full-time',
  salaryRange: '',
  requiredSkills: '',
  experienceLevel: 'Entry-level',
  applicationDeadline: '',
  description: '',
}

function RecruiterDashboardPage() {
  const navigate = useNavigate()
  const { user, logout, updateProfile } = useAuth()

  const [formData, setFormData] = useState(INITIAL_FORM_STATE)
  const [editingJobId, setEditingJobId] = useState(null)
  const [formErrors, setFormErrors] = useState({})
  const [formFeedback, setFormFeedback] = useState({ type: '', message: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [jobs, setJobs] = useState([])
  const [totalJobs, setTotalJobs] = useState(0)
  const [isLoadingJobs, setIsLoadingJobs] = useState(true)
  const [listError, setListError] = useState('')
  const [listErrorStatus, setListErrorStatus] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const [selectedJobForApplicants, setSelectedJobForApplicants] = useState(null)
  const [applicants, setApplicants] = useState([])
  const [isLoadingApplicants, setIsLoadingApplicants] = useState(false)
  const [applicantsError, setApplicantsError] = useState('')
  const [applicantFeedback, setApplicantFeedback] = useState({ type: '', message: '' })
  const [updatingStatusId, setUpdatingStatusId] = useState(null)
  const [applicantStatusFilter, setApplicantStatusFilter] = useState('All')
  const applicantsSectionRef = useRef(null)

  const [showProfilePanel, setShowProfilePanel] = useState(false)
  const [profileForm, setProfileForm] = useState(() => ({
    fullName: user?.fullName || '',
    headline: user?.headline || '',
    companyName: user?.companyName || '',
    companyWebsite: user?.companyWebsite || '',
    location: user?.location || '',
    bio: user?.bio || '',
  }))
  const [profileErrors, setProfileErrors] = useState({})
  const [profileFeedback, setProfileFeedback] = useState({ type: '', message: '' })
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const loadMyJobs = useCallback(async (signal) => {
    try {
      setIsLoadingJobs(true)
      setListError('')
      setListErrorStatus(null)
      const data = await fetchMyJobs({ page: 1, limit: 25 }, signal)
      setJobs(data?.jobs || [])
      setTotalJobs(data?.pagination?.totalJobs || 0)
    } catch (error) {
      if (error.name !== 'AbortError') {
        setListErrorStatus(error.status || null)
        setListError(
          error.status === 401
            ? 'Your session has expired. Please log in to manage your posted jobs.'
            : error.message || 'Could not load your posted jobs.',
        )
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
        setListErrorStatus(null)
        const data = await fetchMyJobs({ page: 1, limit: 25 }, controller.signal)
        setJobs(data?.jobs || [])
        setTotalJobs(data?.pagination?.totalJobs || 0)
      } catch (error) {
        if (error.name !== 'AbortError') {
          setListErrorStatus(error.status || null)
          setListError(
            error.status === 401
              ? 'Your session has expired. Please log in to manage your posted jobs.'
              : error.message || 'Could not load your posted jobs.',
          )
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
      workMode: job.workMode || 'On-site',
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
      workMode: formData.workMode,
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
      if (selectedJobForApplicants?.id === jobId) {
        setSelectedJobForApplicants(null)
        setApplicants([])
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

  const loadApplicantsForJob = async (job) => {
    setSelectedJobForApplicants(job)
    setApplicantStatusFilter('All')
    setIsLoadingApplicants(true)
    setApplicantsError('')
    setApplicantFeedback({ type: '', message: '' })

    try {
      const data = await fetchJobApplicants(job.id, { page: 1, limit: 50 })
      setApplicants(data?.applications || [])
      setTimeout(() => {
        applicantsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 50)
    } catch (error) {
      setApplicants([])
      setApplicantsError(error.message || 'Unable to load applicants for this job.')
    } finally {
      setIsLoadingApplicants(false)
    }
  }

  const handleStatusChange = async (applicationId, nextStatus) => {
    setUpdatingStatusId(applicationId)
    setApplicantFeedback({ type: '', message: '' })

    try {
      const data = await updateApplicationStatus(applicationId, nextStatus)
      const updatedApp = data?.application
      setApplicants((prev) =>
        prev.map((item) => (item.id === applicationId ? updatedApp || { ...item, status: nextStatus } : item)),
      )
      setApplicantFeedback({
        type: 'success',
        message: data?.message || `Application status updated to ${nextStatus}.`,
      })
    } catch (error) {
      setApplicantFeedback({
        type: 'error',
        message: error.message || 'Failed to update application status.',
      })
    } finally {
      setUpdatingStatusId(null)
    }
  }

  const handleSaveRecruiterProfile = async (event) => {
    event.preventDefault()
    const errors = {}
    const fullName = profileForm.fullName.trim()
    const website = profileForm.companyWebsite.trim()

    if (!fullName || fullName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    if (website && !/^https?:\/\/.+/i.test(website)) {
      errors.companyWebsite = 'Website URL must start with http:// or https://.'
    }

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors)
      setProfileFeedback({ type: '', message: '' })
      return
    }

    setIsSavingProfile(true)
    setProfileErrors({})
    setProfileFeedback({ type: '', message: '' })

    try {
      const response = await updateProfile({
        fullName,
        headline: profileForm.headline.trim(),
        companyName: profileForm.companyName.trim(),
        companyWebsite: website,
        location: profileForm.location.trim(),
        bio: profileForm.bio.trim(),
      })
      setProfileFeedback({
        type: 'success',
        message: response?.message || 'Recruiter profile updated successfully.',
      })
    } catch (err) {
      if (err.errors) {
        setProfileErrors(err.errors)
      }
      setProfileFeedback({
        type: 'error',
        message: err.message || 'Failed to update recruiter profile.',
      })
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login')
    } finally {
      setIsLoggingOut(false)
    }
  }

  const totalApplicantsCount = jobs.reduce(
    (sum, job) => sum + (typeof job.applicantCount === 'number' ? job.applicantCount : 0),
    0,
  )

  const filteredApplicants =
    applicantStatusFilter === 'All'
      ? applicants
      : applicants.filter((item) => item.status === applicantStatusFilter)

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

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm">
            <span className="text-slate-500">Active listings: </span>
            <span className="font-bold text-slate-900">{totalJobs}</span>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm">
            <span className="text-indigo-700">Total applicants: </span>
            <span className="font-bold text-indigo-900">{totalApplicantsCount}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowProfilePanel((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <User className="h-4 w-4 text-indigo-600" />
            {showProfilePanel ? 'Hide Profile' : 'Recruiter Profile'}
          </button>
          <Link
            to="/jobs"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            View Public Board
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />
            {isLoggingOut ? 'Signing out...' : 'Logout'}
          </button>
        </div>
      </div>

      {showProfilePanel && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Recruiter Profile
                </h2>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowProfilePanel(false)}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close profile panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {profileFeedback.message && (
            <div
              role={profileFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 flex items-start gap-2 rounded-xl border p-3.5 text-sm ${
                profileFeedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              {profileFeedback.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span>{profileFeedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSaveRecruiterProfile} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
            <FormInput
              id="recruiter-fullname"
              name="fullName"
              label="Full name"
              value={profileForm.fullName}
              onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
              error={profileErrors.fullName}
            />
            <FormInput
              id="recruiter-headline"
              name="headline"
              label="Role / Title"
              value={profileForm.headline}
              onChange={(e) => setProfileForm((p) => ({ ...p, headline: e.target.value }))}
              placeholder="e.g. Technical Recruiter"
            />
            <FormInput
              id="recruiter-company"
              name="companyName"
              label="Company name"
              value={profileForm.companyName}
              onChange={(e) => setProfileForm((p) => ({ ...p, companyName: e.target.value }))}
              placeholder="e.g. CloudPulse Labs"
            />
            <FormInput
              id="recruiter-website"
              name="companyWebsite"
              label="Company website"
              value={profileForm.companyWebsite}
              onChange={(e) => setProfileForm((p) => ({ ...p, companyWebsite: e.target.value }))}
              placeholder="https://company.com"
              error={profileErrors.companyWebsite}
            />
            <FormInput
              id="recruiter-location"
              name="location"
              label="Location"
              value={profileForm.location}
              onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g. Bengaluru, India"
            />
            <div className="sm:col-span-2">
              <label
                htmlFor="recruiter-bio"
                className="block text-sm font-medium text-slate-700"
              >
                Company / Hiring Bio
              </label>
              <textarea
                id="recruiter-bio"
                name="bio"
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                placeholder="Describe your team and what you look for in candidates..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                type="submit"
                isLoading={isSavingProfile}
                loadingText="Saving profile..."
              >
                Save Recruiter Profile
              </Button>
            </div>
          </form>
        </section>
      )}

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

              <div className="grid gap-4 sm:grid-cols-3">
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
                    htmlFor="job-work-mode"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Work mode
                  </label>
                  <select
                    id="job-work-mode"
                    name="workMode"
                    value={formData.workMode}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  >
                    {WORK_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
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
                {listErrorStatus === 401 ? (
                  <Link
                    to="/login"
                    className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Log in
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => loadMyJobs()}
                    className="mt-3 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Retry
                  </button>
                )}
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
                        <button
                          type="button"
                          onClick={() => loadApplicantsForJob(job)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            selectedJobForApplicants?.id === job.id
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Users className="h-3.5 w-3.5" />
                          Applicants ({job.applicantCount ?? 0})
                        </button>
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

      {/* Applicants Management Panel */}
      {selectedJobForApplicants && (
        <section
          ref={applicantsSectionRef}
          className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Applicant Review
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                Applicants for {selectedJobForApplicants.title}
              </h2>
              <p className="text-xs text-slate-500">
                {selectedJobForApplicants.company} &bull; {selectedJobForApplicants.location}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedJobForApplicants(null)
                setApplicants([])
                setApplicantFeedback({ type: '', message: '' })
              }}
              className="inline-flex cursor-pointer items-center gap-1 self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:self-auto"
            >
              <X className="h-3.5 w-3.5" />
              Close Panel
            </button>
          </div>

          {applicantFeedback.message && (
            <div
              role={applicantFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 flex items-start gap-2 rounded-xl border p-3.5 text-sm ${
                applicantFeedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              {applicantFeedback.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span>{applicantFeedback.message}</span>
            </div>
          )}

          {isLoadingApplicants ? (
            <div className="mt-6 space-y-3">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="h-28 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : applicantsError ? (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
              <p className="text-sm text-rose-700">{applicantsError}</p>
              <button
                type="button"
                onClick={() => loadApplicantsForJob(selectedJobForApplicants)}
                className="mt-3 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Retry
              </button>
            </div>
          ) : applicants.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <Users className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-900">
                No applicants yet
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Student applications for this role will appear here once submitted.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {['All', ...APPLICATION_STATUSES].map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => setApplicantStatusFilter(statusOption)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                      applicantStatusFilter === statusOption
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {statusOption}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-4">
                {filteredApplicants.map((application) => (
                <article
                  key={application.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-5"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-bold text-slate-900">
                          {application.student?.fullName || 'Applicant'}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getApplicationStatusBadgeClasses(
                            application.status,
                          )}`}
                        >
                          {application.status}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                        {application.student?.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {application.student.email}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          Applied {formatDisplayDate(application.createdAt)}
                        </span>
                        {application.resumeUrl && (
                          <a
                            href={application.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            View Resume
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <label
                        htmlFor={`status-${application.id}`}
                        className="text-xs font-semibold text-slate-600"
                      >
                        Status:
                      </label>
                      <select
                        id={`status-${application.id}`}
                        value={application.status}
                        disabled={updatingStatusId === application.id}
                        onChange={(e) => handleStatusChange(application.id, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:opacity-60"
                      >
                        {APPLICATION_STATUSES.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Cover Letter
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                      {application.coverLetter}
                    </p>
                  </div>
                </article>
              ))}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default RecruiterDashboardPage
