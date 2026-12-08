import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchJobs } from '../services/jobService'
import JobCard from './JobCard'

function FeaturedJobs() {
  const [jobs, setJobs] = useState([])
  const [totalJobs, setTotalJobs] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadLatestJobs() {
      try {
        setIsLoading(true)
        setError('')
        const data = await fetchJobs({ page: 1, limit: 6 }, controller.signal)
        setJobs(data?.jobs || [])
        setTotalJobs(data?.pagination?.totalJobs || 0)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load latest opportunities.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadLatestJobs()
    return () => controller.abort()
  }, [])

  return (
    <section className="border-t border-slate-200 bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
              Live from HireConnect
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Latest Jobs &amp; Internships
            </h2>
          </div>

          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            View all {totalJobs > 0 ? `${totalJobs} ` : ''}listings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-6"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">{error}</p>
            <Link
              to="/jobs"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Open Jobs Page
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : jobs.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <BriefcaseBusiness className="mx-auto h-8 w-8 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No jobs posted yet
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Recruiters can register or sign in to publish the first opening on HireConnect.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Post a Job as Recruiter
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default FeaturedJobs
