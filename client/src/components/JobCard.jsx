import { ArrowRight, Briefcase, Calendar, IndianRupee, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  formatDisplayDate,
  getCompanyInitials,
  getJobTypeBadgeClasses,
} from '../utils/jobFormatters'

function JobCard({ job }) {
  const jobId = job.id || job._id
  const jobType = job.jobType || job.type || 'Full-time'
  const salary = job.salaryRange || job.salary || 'Not disclosed'
  const experience = job.experienceLevel || job.experience || 'Entry-level'
  const skills = job.requiredSkills || job.skills || []
  const description = job.description || job.summary || ''

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700 ring-1 ring-indigo-100">
              {getCompanyInitials(job.company)}
            </div>
            <div>
              <h3 className="text-lg font-semibold leading-snug text-slate-900">
                {job.title}
              </h3>
              <p className="text-sm font-medium text-slate-600">{job.company}</p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getJobTypeBadgeClasses(
                jobType,
              )}`}
            >
              {jobType}
            </span>
            {job.isDemo && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                Demo Listing
              </span>
            )}
          </div>
        </div>

        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-600">
          {description}
        </p>

        {skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {skills.slice(0, 4).map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
            {skills.length > 4 && (
              <span className="rounded-md bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">
                +{skills.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="grid grid-cols-2 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 text-slate-400" />
            {experience}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
            {salary}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            Due {formatDisplayDate(job.applicationDeadline)}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs text-slate-400">
            Posted {formatDisplayDate(job.createdAt)}
          </span>
          <Link
            to={`/jobs/${jobId}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            View Details
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default JobCard
