import { useState } from 'react'
import { Briefcase, GraduationCap, MapPin, Search } from 'lucide-react'
import { EXPERIENCE_LEVELS, JOB_TYPES } from '../services/jobService'

function JobSearch({
  initialTitle = '',
  initialLocation = '',
  initialJobType = 'All',
  initialExperienceLevel = 'All',
  onSearch,
  compact = false,
  showExperienceFilter = false,
}) {
  const [title, setTitle] = useState(initialTitle)
  const [location, setLocation] = useState(initialLocation)
  const [jobType, setJobType] = useState(initialJobType)
  const [experienceLevel, setExperienceLevel] = useState(initialExperienceLevel)

  const handleSubmit = (event) => {
    event.preventDefault()
    onSearch({
      title: title.trim(),
      location: location.trim(),
      jobType,
      experienceLevel,
    })
  }

  return (
    <section className={compact ? '' : 'mx-auto max-w-5xl px-4 sm:px-6 lg:px-8'}>
      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-slate-200/60 md:grid-cols-12 md:items-center"
      >
        <label
          className={`relative flex items-center ${
            showExperienceFilter ? 'md:col-span-4' : 'md:col-span-5'
          }`}
        >
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Job title or company (e.g. Frontend, CloudPulse)..."
            aria-label="Job title or company"
            className="w-full rounded-xl border border-transparent bg-slate-50 py-3 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:outline-none"
          />
        </label>

        <label
          className={`relative flex items-center ${
            showExperienceFilter ? 'md:col-span-2' : 'md:col-span-3'
          }`}
        >
          <MapPin className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or Remote"
            aria-label="Location"
            className="w-full rounded-xl border border-transparent bg-slate-50 py-3 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:outline-none"
          />
        </label>

        <label className="relative flex items-center md:col-span-2">
          <Briefcase className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            aria-label="Job type"
            className="w-full appearance-none rounded-xl border border-transparent bg-slate-50 py-3 pr-8 pl-10 text-sm text-slate-700 focus:border-indigo-300 focus:bg-white focus:outline-none"
          >
            <option value="All">All Types</option>
            {JOB_TYPES.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption}
              </option>
            ))}
          </select>
        </label>

        {showExperienceFilter && (
          <label className="relative flex items-center md:col-span-2">
            <GraduationCap className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              aria-label="Experience level"
              className="w-full appearance-none rounded-xl border border-transparent bg-slate-50 py-3 pr-8 pl-10 text-sm text-slate-700 focus:border-indigo-300 focus:bg-white focus:outline-none"
            >
              <option value="All">All Levels</option>
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="submit"
          className="w-full cursor-pointer rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 md:col-span-2"
        >
          Search
        </button>
      </form>
    </section>
  )
}

export default JobSearch
