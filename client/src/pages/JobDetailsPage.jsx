import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  IndianRupee,
  LayoutDashboard,
  LogIn,
  MapPin,
  Send,
  UserCheck,
} from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Button from '../components/ui/Button'
import FormInput from '../components/ui/FormInput'
import { useAuth } from '../context/useAuth'
import { applyToJob, fetchMyApplications } from '../services/applicationService'
import { fetchJobById, reportJob } from '../services/jobService'
import {
  formatDisplayDate,
  getApplicationStatusBadgeClasses,
  getCompanyInitials,
  getJobTypeBadgeClasses,
  isDeadlineExpired,
} from '../utils/jobFormatters'

const MIN_COVER_LETTER_LENGTH = 20

function JobDetailsPage() {
  const { id } = useParams()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()

  const [job, setJob] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [existingApplication, setExistingApplication] = useState(null)
  const [isCheckingApplication, setIsCheckingApplication] = useState(false)

  const [showApplyForm, setShowApplyForm] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [resumeUrl, setResumeUrl] = useState(() => user?.resumeUrl || '')
  const [formErrors, setFormErrors] = useState({})
  const [submitFeedback, setSubmitFeedback] = useState({ type: '', message: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [showReportForm, setShowReportForm] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportFeedback, setReportFeedback] = useState({ type: '', message: '' })
  const [isReporting, setIsReporting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadJob() {
      try {
        setIsLoading(true)
        setError('')
        const data = await fetchJobById(id, controller.signal)
        setJob(data?.job || null)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load job details.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadJob()
    return () => controller.abort()
  }, [id])

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'Student') {
      return
    }

    const controller = new AbortController()

    async function checkExistingApplication() {
      try {
        setIsCheckingApplication(true)
        const data = await fetchMyApplications({ page: 1, limit: 50 }, controller.signal)
        const matched = (data?.applications || []).find(
          (app) => (app.job?.id || app.job) === id,
        )
        setExistingApplication(matched || null)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setExistingApplication(null)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsCheckingApplication(false)
        }
      }
    }

    checkExistingApplication()
    return () => controller.abort()
  }, [id, isAuthenticated, user?.role])

  const validateApplicationForm = () => {
    const nextErrors = {}
    const trimmedCover = coverLetter.trim()
    const trimmedResume = resumeUrl.trim()

    if (!trimmedCover) {
      nextErrors.coverLetter = 'Cover letter is required.'
    } else if (trimmedCover.length < MIN_COVER_LETTER_LENGTH) {
      nextErrors.coverLetter = `Cover letter must be at least ${MIN_COVER_LETTER_LENGTH} characters.`
    } else if (trimmedCover.length > 3000) {
      nextErrors.coverLetter = 'Cover letter cannot exceed 3000 characters.'
    }

    if (trimmedResume && !/^https?:\/\/.+/i.test(trimmedResume)) {
      nextErrors.resumeUrl = 'Resume URL must start with http:// or https://.'
    }

    return nextErrors
  }

  const handleApplySubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || existingApplication) return

    const validationErrors = validateApplicationForm()
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors)
      setSubmitFeedback({ type: '', message: '' })
      return
    }

    setIsSubmitting(true)
    setFormErrors({})
    setSubmitFeedback({ type: '', message: '' })

    try {
      const payload = {
        coverLetter: coverLetter.trim(),
        ...(resumeUrl.trim() ? { resumeUrl: resumeUrl.trim() } : {}),
      }
      const data = await applyToJob(id, payload)
      setExistingApplication(data?.application || { status: 'Applied', createdAt: new Date().toISOString() })
      setShowApplyForm(false)
      setCoverLetter('')
      setResumeUrl('')
      setSubmitFeedback({
        type: 'success',
        message: data?.message || 'Application submitted successfully.',
      })
    } catch (err) {
      if (err.errors) {
        setFormErrors(err.errors)
      }
      setSubmitFeedback({
        type: 'error',
        message:
          err.status === 401
            ? 'Your session has expired. Please log in again to apply.'
            : err.message || 'Unable to submit your application.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReportSubmit = async (event) => {
    event.preventDefault()
    const trimmedReason = reportReason.trim()
    if (trimmedReason.length < 10) {
      setReportFeedback({
        type: 'error',
        message: 'Please provide at least 10 characters explaining the issue.',
      })
      return
    }

    setIsReporting(true)
    setReportFeedback({ type: '', message: '' })

    try {
      const data = await reportJob(id, trimmedReason)
      setReportFeedback({
        type: 'success',
        message: data?.message || 'Job reported for administrator review.',
      })
      setReportReason('')
      setShowReportForm(false)
    } catch (err) {
      setReportFeedback({
        type: 'error',
        message: err.message || 'Unable to submit report.',
      })
    } finally {
      setIsReporting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-rose-200 bg-white p-10 text-center shadow-xs">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">
            Job details unavailable
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {error || 'This job posting could not be found.'}
          </p>
          <Link
            to="/jobs"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all jobs
          </Link>
        </div>
      </div>
    )
  }

  const deadlinePassed = isDeadlineExpired(job.applicationDeadline)
  const isOwner = user?.id && job.recruiter?.id && user.id === job.recruiter.id
  const isStudent = user?.role === 'Student'
  const activeExistingApplication = isStudent ? existingApplication : null

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs &amp; Internships
      </Link>

      <article className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-base font-bold text-indigo-700 ring-1 ring-indigo-100">
              {getCompanyInitials(job.company)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getJobTypeBadgeClasses(
                    job.jobType,
                  )}`}
                >
                  {job.jobType}
                </span>
                {job.workMode && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {job.workMode}
                  </span>
                )}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    deadlinePassed
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                      : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  }`}
                >
                  {deadlinePassed ? 'Applications Closed' : 'Accepting Applications'}
                </span>
                {job.isDemo && (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                    Demo Listing
                  </span>
                )}
              </div>

              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {job.title}
              </h1>
              <p className="mt-1 inline-flex items-center gap-1.5 text-base font-medium text-slate-700">
                <Building2 className="h-4 w-4 text-slate-400" />
                {job.company}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isOwner && (
              <Link
                to="/recruiter/dashboard"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <LayoutDashboard className="h-4 w-4" />
                Manage in Dashboard
              </Link>
            )}

            {isStudent && !activeExistingApplication && !deadlinePassed && !isCheckingApplication && (
              <Button
                type="button"
                onClick={() => {
                  setShowApplyForm((prev) => {
                    const next = !prev
                    if (next && !resumeUrl && user?.resumeUrl) {
                      setResumeUrl(user.resumeUrl)
                    }
                    return next
                  })
                  setSubmitFeedback({ type: '', message: '' })
                }}
              >
                <Send className="h-4 w-4" />
                {showApplyForm ? 'Hide Application Form' : 'Apply Now'}
              </Button>
            )}

            {!isAuthenticated && !deadlinePassed && (
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <LogIn className="h-4 w-4" />
                Sign in to Apply
              </Link>
            )}
          </div>
        </div>

        {/* Demo Listing Notice */}
        {job.isDemo && (
          <div
            role="note"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Demo Listing:</strong> This is a fictional sample posting added
              for exploring and testing HireConnect. It is not a genuine vacancy.
            </span>
          </div>
        )}

        {/* Key metadata grid */}
        <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Location</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <MapPin className="h-4 w-4 text-indigo-600" />
              {job.location}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Compensation</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <IndianRupee className="h-4 w-4 text-indigo-600" />
              {job.salaryRange}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Experience Level</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Briefcase className="h-4 w-4 text-indigo-600" />
              {job.experienceLevel}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Application Deadline</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Calendar className="h-4 w-4 text-indigo-600" />
              {formatDisplayDate(job.applicationDeadline)}
            </p>
          </div>
        </div>

        {/* Application Status & Inline Apply Section */}
        <section className="mt-6">
          {submitFeedback.message && (
            <div
              role={submitFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mb-4 flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
                submitFeedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              {submitFeedback.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span>{submitFeedback.message}</span>
            </div>
          )}

          {isStudent && isCheckingApplication && (
            <div className="h-16 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
          )}

          {isStudent && !isCheckingApplication && activeExistingApplication && (
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      You have already applied for this role
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getApplicationStatusBadgeClasses(
                        activeExistingApplication.status,
                      )}`}
                    >
                      {activeExistingApplication.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Submitted on {formatDisplayDate(activeExistingApplication.createdAt)}
                  </p>
                </div>
              </div>
              <Link
                to="/student/dashboard"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
              >
                <FileText className="h-3.5 w-3.5" />
                View My Applications
              </Link>
            </div>
          )}

          {isStudent && !activeExistingApplication && showApplyForm && !deadlinePassed && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5">
              <h2 className="text-base font-bold text-slate-900">
                Submit Your Application
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Tell {job.company} why you are a great fit for {job.title}.
              </p>

              <form onSubmit={handleApplySubmit} noValidate className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="application-cover-letter"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Cover letter <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="application-cover-letter"
                    name="coverLetter"
                    rows={5}
                    value={coverLetter}
                    onChange={(e) => {
                      setCoverLetter(e.target.value)
                      if (formErrors.coverLetter) {
                        setFormErrors((prev) => ({ ...prev, coverLetter: '' }))
                      }
                    }}
                    placeholder="Highlight your relevant projects, skills, and interest in this role (minimum 20 characters)..."
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                      formErrors.coverLetter
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-100'
                        : 'border-slate-300 bg-white focus:border-indigo-500 focus:ring-indigo-100'
                    }`}
                  />
                  <div className="mt-1 flex items-center justify-between text-xs">
                    {formErrors.coverLetter ? (
                      <p role="alert" className="font-medium text-rose-600">
                        {formErrors.coverLetter}
                      </p>
                    ) : (
                      <span className="text-slate-500">Minimum 20 characters</span>
                    )}
                    <span className="text-slate-400">{coverLetter.trim().length} / 3000</span>
                  </div>
                </div>

                <FormInput
                  id="application-resume-url"
                  name="resumeUrl"
                  type="url"
                  label="Resume link (optional)"
                  value={resumeUrl}
                  onChange={(e) => {
                    setResumeUrl(e.target.value)
                    if (formErrors.resumeUrl) {
                      setFormErrors((prev) => ({ ...prev, resumeUrl: '' }))
                    }
                  }}
                  placeholder="https://drive.google.com/..."
                  hint="Optional link to your resume PDF or portfolio. You can also upload a PDF from your Student Dashboard."
                  error={formErrors.resumeUrl}
                />

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowApplyForm(false)}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <Button
                    type="submit"
                    isLoading={isSubmitting}
                    loadingText="Submitting application..."
                    disabled={isSubmitting}
                  >
                    <Send className="h-4 w-4" />
                    Submit Application
                  </Button>
                </div>
              </form>
            </div>
          )}

          {!isAuthenticated && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
              <p className="text-sm text-slate-600">
                {deadlinePassed
                  ? 'Applications for this position are closed.'
                  : 'Log in with a Student account to apply for this position and track your status.'}
              </p>
              {!deadlinePassed && (
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    to="/login"
                    state={{ from: location.pathname }}
                    className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          )}

          {isAuthenticated && user?.role === 'Recruiter' && !isOwner && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              You are signed in as a Recruiter. Switch to a Student account to submit job applications.
            </div>
          )}
        </section>

        {/* Required Skills */}
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Required Skills
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(job.requiredSkills || []).map((skill) => (
              <span
                key={skill}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>

        {/* Job Description */}
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Job Description
          </h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
            {job.description}
          </p>
        </section>

        {/* Recruiter & Company Footer */}
        <div className="mt-8 flex flex-col justify-between gap-4 border-t border-slate-200 pt-6 text-sm text-slate-600 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <UserCheck className="h-4 w-4 text-indigo-600" />
              Posted by {job.recruiter?.fullName || 'Verified Recruiter'} ({job.company})
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Clock className="h-4 w-4 text-slate-400" />
              Published {formatDisplayDate(job.createdAt)}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated && !isOwner && (
              <button
                type="button"
                onClick={() => setShowReportForm((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" />
                Report Job
              </button>
            )}
            <Link
              to="/jobs"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Browse more roles &rarr;
            </Link>
          </div>
        </div>

        {reportFeedback.message && (
          <div
            role={reportFeedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-4 rounded-xl border p-3 text-xs font-medium ${
              reportFeedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {reportFeedback.message}
          </div>
        )}

        {showReportForm && isAuthenticated && !isOwner && (
          <form
            onSubmit={handleReportSubmit}
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50/40 p-4"
          >
            <label
              htmlFor="report-job-reason"
              className="block text-xs font-semibold text-slate-800"
            >
              Why are you reporting this job posting?
            </label>
            <textarea
              id="report-job-reason"
              rows={2}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe spam, misleading pay, or policy violation (at least 10 characters)..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-rose-400 focus:outline-none"
            />
            <div className="mt-2.5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportForm(false)}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isReporting}
                className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isReporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </article>
    </div>
  )
}

export default JobDetailsPage
