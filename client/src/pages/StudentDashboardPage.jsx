import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  IndianRupee,
  LogOut,
  MapPin,
  Pencil,
  Upload,
  User,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import FormInput from '../components/ui/FormInput'
import { useAuth } from '../context/useAuth'
import {
  APPLICATION_STATUSES,
  fetchMyApplications,
} from '../services/applicationService'
import { uploadResumePdf } from '../services/resumeService'
import {
  formatDisplayDate,
  getApplicationStatusBadgeClasses,
  getJobTypeBadgeClasses,
} from '../utils/jobFormatters'

const APPLICATIONS_PER_PAGE = 8

function StudentDashboardPage() {
  const navigate = useNavigate()
  const { user, setUser, logout, updateProfile } = useAuth()

  const [activeTab, setActiveTab] = useState('applications')
  const [statusFilter, setStatusFilter] = useState('All')

  const [applications, setApplications] = useState([])
  const [pagination, setPagination] = useState({
    totalApplications: 0,
    currentPage: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  })
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [errorStatus, setErrorStatus] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [profileForm, setProfileForm] = useState(() => ({
    fullName: user?.fullName || '',
    headline: user?.headline || '',
    location: user?.location || '',
    skills: Array.isArray(user?.skills) ? user.skills.join(', ') : '',
    bio: user?.bio || '',
    resumeUrl: user?.resumeUrl || '',
  }))
  const [profileErrors, setProfileErrors] = useState({})
  const [profileFeedback, setProfileFeedback] = useState({ type: '', message: '' })
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isUploadingResume, setIsUploadingResume] = useState(false)
  const [resumeUploadFeedback, setResumeUploadFeedback] = useState({ type: '', message: '' })
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function fetchApplications() {
      try {
        setIsLoading(true)
        setError('')
        setErrorStatus(null)
        const data = await fetchMyApplications(
          { page, limit: APPLICATIONS_PER_PAGE },
          controller.signal,
        )
        setApplications(data?.applications || [])
        setPagination(
          data?.pagination || {
            totalApplications: 0,
            currentPage: page,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        )
      } catch (err) {
        if (err.name !== 'AbortError') {
          setErrorStatus(err.status || null)
          setError(
            err.status === 401
              ? 'Your session has expired or you are logged out. Please sign in to view your applications.'
              : err.message || 'Could not load your job applications.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    fetchApplications()
    return () => controller.abort()
  }, [page, reloadKey])

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login')
    } finally {
      setIsLoggingOut(false)
    }
  }

  const handleProfileChange = (event) => {
    const { name, value } = event.target
    setProfileForm((prev) => ({ ...prev, [name]: value }))
    if (profileErrors[name]) {
      setProfileErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (profileFeedback.message) {
      setProfileFeedback({ type: '', message: '' })
    }
  }

  const handleSaveProfile = async (event) => {
    event.preventDefault()

    const errors = {}
    const trimmedName = profileForm.fullName.trim()
    const trimmedResume = profileForm.resumeUrl.trim()

    if (!trimmedName || trimmedName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    if (
      trimmedResume &&
      !/^https?:\/\/.+/i.test(trimmedResume) &&
      !trimmedResume.startsWith('/')
    ) {
      errors.resumeUrl = 'Resume URL must start with http:// or https://.'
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
        fullName: trimmedName,
        headline: profileForm.headline.trim(),
        location: profileForm.location.trim(),
        skills: profileForm.skills,
        bio: profileForm.bio.trim(),
        resumeUrl: trimmedResume,
      })
      setProfileFeedback({
        type: 'success',
        message: response?.message || 'Profile updated successfully.',
      })
    } catch (err) {
      if (err.errors) {
        setProfileErrors(err.errors)
      }
      setProfileFeedback({
        type: 'error',
        message: err.message || 'Unable to update your profile.',
      })
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleResumeFileChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setResumeUploadFeedback({
        type: 'error',
        message: 'Only PDF files are supported for resume upload.',
      })
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setResumeUploadFeedback({
        type: 'error',
        message: 'Resume file size must be 5 MB or less.',
      })
      return
    }

    setIsUploadingResume(true)
    setResumeUploadFeedback({ type: '', message: '' })

    try {
      const data = await uploadResumePdf(file)
      if (data?.user) {
        setUser(data.user)
      }
      setProfileForm((prev) => ({
        ...prev,
        resumeUrl: data?.resumeUrl || prev.resumeUrl,
      }))
      setResumeUploadFeedback({
        type: 'success',
        message: data?.message || 'PDF resume uploaded and linked to your profile.',
      })
    } catch (err) {
      setResumeUploadFeedback({
        type: 'error',
        message: err.message || 'Could not upload PDF resume.',
      })
    } finally {
      setIsUploadingResume(false)
    }
  }

  const statusCounts = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = applications.filter((app) => app.status === status).length
    return acc
  }, {})

  const filteredApplications =
    statusFilter === 'All'
      ? applications
      : applications.filter((app) => app.status === statusFilter)

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Student Workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Welcome, {user?.fullName || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user?.headline || user?.email || 'Track your applications, resume, and career profile.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/jobs"
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            Browse Jobs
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

      {/* Summary Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Applications</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {pagination.totalApplications}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Reviewed / Shortlisted</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            {(statusCounts.Reviewed || 0) + (statusCounts.Shortlisted || 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Selected</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {statusCounts.Selected || 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Default Resume</p>
          <p className="mt-1 truncate text-sm font-semibold text-slate-800">
            {user?.resumeUrl ? (
              <a
                href={user.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:underline"
              >
                {user.resumeName || 'Resume linked'}
              </a>
            ) : (
              <span className="text-slate-400">Not added yet</span>
            )}
          </p>
        </div>
      </div>

      {/* Dashboard Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('applications')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'applications'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="h-4 w-4" />
          My Applications ({pagination.totalApplications})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'profile'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <User className="h-4 w-4" />
          Profile &amp; Resume
        </button>
      </div>

      {activeTab === 'applications' ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Application History</h2>
              <p className="text-sm text-slate-600">
                Track every job you applied to and see updates from recruiters.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['All', ...APPLICATION_STATUSES].map((statusOption) => (
                <button
                  key={statusOption}
                  type="button"
                  onClick={() => setStatusFilter(statusOption)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === statusOption
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {statusOption}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="mt-6 space-y-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : error ? (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-rose-600" />
              <p className="mt-2 text-sm text-rose-700">{error}</p>
              {errorStatus === 401 ? (
                <Link
                  to="/login"
                  className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Log in
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="mt-4 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Retry
                </button>
              )}
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <FileText className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                {applications.length === 0
                  ? 'No applications submitted yet'
                  : `No applications with status "${statusFilter}"`}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {applications.length === 0
                  ? 'Explore open internships and full-time roles to submit your first application.'
                  : 'Try selecting another status filter or browse more open roles.'}
              </p>
              <Link
                to="/jobs"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Find Jobs &amp; Internships
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 space-y-4">
                {filteredApplications.map((application) => {
                  const job = application.job
                  return (
                    <article
                      key={application.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {job?.title || 'Job posting no longer available'}
                            </h3>
                            {job?.jobType && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getJobTypeBadgeClasses(
                                  job.jobType,
                                )}`}
                              >
                                {job.jobType}
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getApplicationStatusBadgeClasses(
                                application.status,
                              )}`}
                            >
                              {application.status}
                            </span>
                          </div>

                          {job && (
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                {job.company}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                {job.location}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                                {job.salaryRange}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                                {job.experienceLevel}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {application.resumeUrl && (
                            <a
                              href={application.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Resume
                            </a>
                          )}
                          {job?.id && (
                            <Link
                              to={`/jobs/${job.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View Job
                            </Link>
                          )}
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                        {application.coverLetter}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          Applied {formatDisplayDate(application.createdAt)}
                        </span>
                        {job?.applicationDeadline && (
                          <span>
                            Job Deadline: {formatDisplayDate(job.applicationDeadline)}
                          </span>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">
                  <button
                    type="button"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <span className="text-sm font-medium text-slate-600">
                    Page{' '}
                    <span className="font-semibold text-slate-900">
                      {pagination.currentPage}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold text-slate-900">
                      {pagination.totalPages}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Student Profile Preview */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {user?.fullName || 'Student'}
                </h2>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-400">Headline</p>
                <p className="text-slate-700">
                  {user?.headline || 'Add a headline like "Final-year CS Student | MERN Stack"'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Location</p>
                <p className="text-slate-700">{user?.location || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Skills</p>
                {user?.skills?.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {user.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500">No skills listed yet.</p>
                )}
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Bio</p>
                <p className="whitespace-pre-line text-slate-600">
                  {user?.bio || 'Tell recruiters about your projects and career interests.'}
                </p>
              </div>
            </div>
          </section>

          {/* Edit Profile & Resume Management */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
              <Pencil className="h-5 w-5 text-indigo-600" />
              Edit Profile &amp; Resume
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Keep your profile and default resume link up to date for quick applications.
            </p>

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

            <form onSubmit={handleSaveProfile} noValidate className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  id="student-fullname"
                  name="fullName"
                  label="Full name"
                  value={profileForm.fullName}
                  onChange={handleProfileChange}
                  error={profileErrors.fullName}
                />
                <FormInput
                  id="student-location"
                  name="location"
                  label="Location"
                  value={profileForm.location}
                  onChange={handleProfileChange}
                  placeholder="e.g. Pune, India"
                  error={profileErrors.location}
                />
              </div>

              <FormInput
                id="student-headline"
                name="headline"
                label="Headline"
                value={profileForm.headline}
                onChange={handleProfileChange}
                placeholder="e.g. Full-Stack Developer | React & Node.js"
                error={profileErrors.headline}
              />

              <FormInput
                id="student-skills"
                name="skills"
                label="Skills"
                value={profileForm.skills}
                onChange={handleProfileChange}
                placeholder="React, Node.js, MongoDB, Tailwind CSS"
                hint="Separate multiple skills with commas."
                error={profileErrors.skills}
              />

              <FormInput
                id="student-resume-url"
                name="resumeUrl"
                type="url"
                label="Resume link"
                value={profileForm.resumeUrl}
                onChange={handleProfileChange}
                placeholder="https://drive.google.com/..."
                hint="Paste a direct resume URL or upload a PDF below (max 5 MB)."
                error={profileErrors.resumeUrl}
              />

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Upload PDF Resume
                    </p>
                    <p className="text-xs text-slate-500">
                      PDF only, max 5 MB. Replaces your current saved resume.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50">
                    <Upload className="h-3.5 w-3.5" />
                    {isUploadingResume ? 'Uploading...' : 'Choose PDF'}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      disabled={isUploadingResume}
                      onChange={handleResumeFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {resumeUploadFeedback.message && (
                  <p
                    role={resumeUploadFeedback.type === 'error' ? 'alert' : 'status'}
                    className={`mt-2.5 text-xs font-medium ${
                      resumeUploadFeedback.type === 'error'
                        ? 'text-rose-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {resumeUploadFeedback.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="student-bio"
                  className="block text-sm font-medium text-slate-700"
                >
                  About / Bio
                </label>
                <textarea
                  id="student-bio"
                  name="bio"
                  rows={4}
                  value={profileForm.bio}
                  onChange={handleProfileChange}
                  placeholder="Share your education, internships, or key projects..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                isLoading={isSavingProfile}
                loadingText="Saving profile..."
              >
                Save Profile
              </Button>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default StudentDashboardPage
