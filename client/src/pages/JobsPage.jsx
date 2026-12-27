import { useEffect, useState } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, FilterX } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router-dom'
import JobCard from '../components/JobCard'
import JobSearch from '../components/JobSearch'
import { EXPERIENCE_LEVELS, JOB_TYPES, WORK_MODES, fetchJobs } from '../services/jobService'

const JOBS_PER_PAGE = 6

function JobsPage() {
  const routerLocation = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const title = searchParams.get('title') || ''
  const location = searchParams.get('location') || ''
  const jobType = searchParams.get('jobType') || 'All'
  const experienceLevel = searchParams.get('experienceLevel') || 'All'
  const workMode = searchParams.get('workMode') || 'All'
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1

  const [jobs, setJobs] = useState([])
  const [pagination, setPagination] = useState({
    totalJobs: 0,
    currentPage: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const routeNotice = routerLocation.state?.notice || ''

  useEffect(() => {
    const controller = new AbortController()

    async function loadJobs() {
      try {
        setIsLoading(true)
        setError('')
        const data = await fetchJobs(
          {
            title,
            location,
            jobType,
            experienceLevel,
            workMode,
            page,
            limit: JOBS_PER_PAGE,
          },
          controller.signal,
        )
        setJobs(data?.jobs || [])
        setPagination(
          data?.pagination || {
            totalJobs: 0,
            currentPage: page,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        )
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load jobs from the server.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadJobs()
    return () => controller.abort()
  }, [title, location, jobType, experienceLevel, workMode, page, reloadKey])

  const updateParams = (updates, resetPage = true) => {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (value && value !== 'All') {
        params.set(key, String(value))
      } else {
        params.delete(key)
      }
    }
    if (resetPage) {
      params.delete('page')
    }
    setSearchParams(params)
  }

  const handleSearch = ({
    title: nextTitle,
    location: nextLocation,
    jobType: nextJobType,
    experienceLevel: nextExperience,
  }) => {
    updateParams({
      title: nextTitle,
      location: nextLocation,
      jobType: nextJobType,
      experienceLevel: nextExperience,
    })
  }

  const handlePageChange = (nextPage) => {
    updateParams({ page: nextPage > 1 ? nextPage : '' }, false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleClearFilters = () => {
    setSearchParams({})
  }

  const hasActiveFilters =
    Boolean(title) ||
    Boolean(location) ||
    jobType !== 'All' ||
    experienceLevel !== 'All' ||
    workMode !== 'All'

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {routeNotice && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{routeNotice}</span>
        </div>
      )}

      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          Open Positions
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Jobs &amp; Internships
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Browse real opportunities posted by recruiters on HireConnect, filtered
          directly via MongoDB queries.
        </p>
      </div>

      <JobSearch
        key={`${title}|${location}|${jobType}|${experienceLevel}`}
        compact
        showExperienceFilter
        initialTitle={title}
        initialLocation={location}
        initialJobType={jobType}
        initialExperienceLevel={experienceLevel}
        onSearch={handleSearch}
      />

      {/* Quick job type & experience filter pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParams({ jobType: 'All' })}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            jobType === 'All'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          All Types
        </button>

        {JOB_TYPES.map((typeOption) => (
          <button
            key={typeOption}
            type="button"
            onClick={() => updateParams({ jobType: typeOption })}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              jobType === typeOption
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {typeOption}
          </button>
        ))}

        <span className="mx-1 hidden h-4 w-px bg-slate-300 sm:inline-block" />

        {EXPERIENCE_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            onClick={() =>
              updateParams({
                experienceLevel: experienceLevel === level ? 'All' : level,
              })
            }
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              experienceLevel === level
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {level}
          </button>
        ))}

        <span className="mx-1 hidden h-4 w-px bg-slate-300 sm:inline-block" />

        {WORK_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() =>
              updateParams({
                workMode: workMode === mode ? 'All' : mode,
              })
            }
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              workMode === mode
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {mode}
          </button>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between border-b border-slate-200 pb-4">
        <p className="text-sm text-slate-600">
          Showing{' '}
          <span className="font-semibold text-slate-900">
            {pagination.totalJobs}
          </span>{' '}
          {pagination.totalJobs === 1 ? 'opportunity' : 'opportunities'}
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <FilterX className="h-3.5 w-3.5" />
            Clear all filters
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-12 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-rose-600" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">
            Could not load job listings
          </h2>
          <p className="mt-1 text-sm text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((prev) => prev + 1)}
            className="mt-4 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Try Again
          </button>
        </div>
      ) : jobs.length > 0 ? (
        <>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => handlePageChange(pagination.currentPage - 1)}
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
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No matching jobs found
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try adjusting your job title, location, type, or experience filter.'
              : 'No jobs have been published yet. Check back soon or post one as a Recruiter.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default JobsPage
