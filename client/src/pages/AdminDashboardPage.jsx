import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  Flag,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import {
  fetchAdminJobs,
  fetchAdminOverview,
  fetchAdminUsers,
  removeAdminJob,
  toggleUserActiveStatus,
} from '../services/adminService'
import { formatDisplayDate } from '../utils/jobFormatters'

function AdminDashboardPage() {
  const { user: currentUser } = useAuth()

  const [activeTab, setActiveTab] = useState('overview')
  const [overview, setOverview] = useState(null)
  const [users, setUsers] = useState([])
  const [userRoleFilter, setUserRoleFilter] = useState('All')
  const [jobs, setJobs] = useState([])
  const [reportedOnly, setReportedOnly] = useState(false)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [errorStatus, setErrorStatus] = useState(null)
  const [actionFeedback, setActionFeedback] = useState({ type: '', message: '' })
  const [busyId, setBusyId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadAdminData() {
      try {
        setIsLoading(true)
        setError('')
        setErrorStatus(null)
        const [overviewRes, usersRes, jobsRes] = await Promise.all([
          fetchAdminOverview(controller.signal),
          fetchAdminUsers(userRoleFilter, controller.signal),
          fetchAdminJobs(reportedOnly, controller.signal),
        ])
        setOverview(overviewRes)
        setUsers(usersRes?.users || [])
        setJobs(jobsRes?.jobs || [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setErrorStatus(err.status || null)
          setError(
            err.status === 401
              ? 'Your session has expired. Please log in with an Admin account.'
              : err.message || 'Failed to load administrator dashboard.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadAdminData()
    return () => controller.abort()
  }, [userRoleFilter, reportedOnly, reloadKey])

  const handleToggleUserStatus = async (targetUser) => {
    setBusyId(targetUser.id)
    setActionFeedback({ type: '', message: '' })

    try {
      const nextActive = targetUser.isActive === false
      const res = await toggleUserActiveStatus(targetUser.id, nextActive)
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? res?.user || { ...u, isActive: nextActive } : u)),
      )
      setActionFeedback({
        type: 'success',
        message: res?.message || 'User status updated.',
      })
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: err.message || 'Could not update user status.',
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleRemoveJob = async (jobId) => {
    setBusyId(jobId)
    setActionFeedback({ type: '', message: '' })

    try {
      const res = await removeAdminJob(jobId)
      setActionFeedback({
        type: 'success',
        message: res?.message || 'Job removed successfully.',
      })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: err.message || 'Could not remove job posting.',
      })
    } finally {
      setBusyId(null)
    }
  }

  const stats = overview?.stats || {
    totalStudents: 0,
    totalRecruiters: 0,
    totalJobs: 0,
    totalApplications: 0,
    reportedJobsCount: 0,
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-indigo-600">
            <ShieldAlert className="h-4 w-4" />
            Platform Administration
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Admin Control Center
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor platform activity, manage user accounts, and moderate reported job postings.
          </p>
        </div>

        <Link
          to="/jobs"
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          View Public Jobs
        </Link>
      </div>

      {/* Platform KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Students</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalStudents}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Recruiters</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalRecruiters}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Jobs</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">{stats.totalJobs}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Applications</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.totalApplications}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 shadow-xs">
          <p className="text-xs font-medium text-rose-700">Reported Jobs</p>
          <p className="mt-1 text-2xl font-bold text-rose-700">{stats.reportedJobsCount}</p>
        </div>
      </div>

      {actionFeedback.message && (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-6 flex items-start gap-2 rounded-xl border p-3.5 text-sm ${
            actionFeedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {actionFeedback.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span>{actionFeedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview', label: 'Platform Activity' },
          { id: 'users', label: `Manage Users (${users.length})` },
          { id: 'jobs', label: `Job Moderation (${jobs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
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
      ) : activeTab === 'overview' ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <Users className="h-4 w-4 text-indigo-600" />
              Recent Registrations
            </h2>
            <div className="mt-4 space-y-3">
              {(overview?.activity?.recentUsers || []).map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{u.fullName}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </div>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-semibold text-indigo-700">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <BriefcaseBusiness className="h-4 w-4 text-indigo-600" />
              Recent Job Postings
            </h2>
            <div className="mt-4 space-y-3">
              {(overview?.activity?.recentJobs || []).map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{job.title}</p>
                    <p className="text-slate-500">{job.company}</p>
                  </div>
                  {job.isReported ? (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-700">
                      Reported ({job.reportCount})
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      {formatDisplayDate(job.createdAt)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <Flag className="h-4 w-4 text-indigo-600" />
              Recent Applications
            </h2>
            <div className="mt-4 space-y-3">
              {(overview?.activity?.recentApplications || []).map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{app.studentName}</p>
                    <p className="text-slate-500">
                      {app.jobTitle} {app.company ? `• ${app.company}` : ''}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-700">
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : activeTab === 'users' ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Platform Users</h2>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Student', 'Recruiter', 'Admin'].map((roleOpt) => (
                <button
                  key={roleOpt}
                  type="button"
                  onClick={() => setUserRoleFilter(roleOpt)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                    userRoleFilter === roleOpt
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {roleOpt}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {users.map((u) => {
              const isSelf = u.id === currentUser?.id
              const active = u.isActive !== false
              return (
                <div
                  key={u.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{u.fullName}</p>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {u.role}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {active ? 'Active' : 'Suspended'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {u.email} &bull; Joined {formatDisplayDate(u.createdAt)}
                    </p>
                  </div>

                  {!isSelf && (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => handleToggleUserStatus(u)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                        active
                          ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {active ? (
                        <>
                          <UserX className="h-3.5 w-3.5" />
                          Suspend
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Activate
                        </>
                      )}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ) : (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Job Postings &amp; Reports</h2>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={reportedOnly}
                onChange={(e) => setReportedOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Show reported jobs only
            </label>
          </div>

          {jobs.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">
              {reportedOnly
                ? 'No reported job postings right now.'
                : 'No job postings found.'}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {jobs.map((job) => (
                <article
                  key={job.id}
                  className={`rounded-xl border p-4 ${
                    job.isReported
                      ? 'border-rose-200 bg-rose-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {job.jobType}
                        </span>
                        {job.isReported && (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                            Reported ({job.reports?.length || 0})
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {job.company} &bull; {job.location} &bull; Posted by{' '}
                        {job.recruiter?.fullName || 'Recruiter'}
                      </p>

                      {job.reports?.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-rose-800">
                          {job.reports.map((report, index) => (
                            <li key={index} className="rounded-md bg-white/80 px-2.5 py-1">
                              Reason: {report.reason}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleRemoveJob(job.id)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {busyId === job.id ? 'Removing...' : 'Remove Job'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default AdminDashboardPage
