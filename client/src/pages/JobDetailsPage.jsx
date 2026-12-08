import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  UserCheck,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { fetchJobById } from '../services/jobService'
import {
  formatDisplayDate,
  getCompanyInitials,
  getJobTypeBadgeClasses,
  isDeadlineExpired,
} from '../utils/jobFormatters'

function JobDetailsPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [job, setJob] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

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
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    deadlinePassed
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                      : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  }`}
                >
                  {deadlinePassed ? 'Applications Closed' : 'Accepting Applications'}
                </span>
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

          {isOwner && (
            <Link
              to="/recruiter/dashboard"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <LayoutDashboard className="h-4 w-4" />
              Manage in Dashboard
            </Link>
          )}
        </div>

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

          <Link
            to="/jobs"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Browse more roles &rarr;
          </Link>
        </div>
      </article>
    </div>
  )
}

export default JobDetailsPage
