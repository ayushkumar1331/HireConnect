import { Briefcase, Clock, IndianRupee, MapPin } from 'lucide-react'

function JobCard({ job }) {
  const isInternship = job.type === 'Internship'

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700 ring-1 ring-indigo-100">
              {job.companyInitials}
            </div>
            <div>
              <h3 className="text-lg font-semibold leading-snug text-slate-900">
                {job.title}
              </h3>
              <p className="text-sm font-medium text-slate-600">{job.company}</p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
              isInternship
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
            }`}
          >
            {job.type}
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          {job.summary}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {job.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="grid grid-cols-2 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 text-slate-400" />
            {job.workMode}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
            {job.salary}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {job.postedAt}
          </span>
        </div>
      </div>
    </article>
  )
}

export default JobCard
