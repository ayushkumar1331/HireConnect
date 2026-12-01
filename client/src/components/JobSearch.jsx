import { useState } from 'react'
import { Briefcase, MapPin, Search } from 'lucide-react'

function JobSearch({
  initialQuery = '',
  initialLocation = '',
  initialType = 'All',
  onSearch,
  compact = false,
}) {
  const [query, setQuery] = useState(initialQuery)
  const [location, setLocation] = useState(initialLocation)
  const [type, setType] = useState(initialType)

  const handleSubmit = (event) => {
    event.preventDefault()
    onSearch({
      query: query.trim(),
      location: location.trim(),
      type,
    })
  }

  return (
    <section className={compact ? '' : 'mx-auto max-w-5xl px-4 sm:px-6 lg:px-8'}>
      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-slate-200/60 md:grid-cols-12 md:items-center"
      >
        <label className="relative flex items-center md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Job title, skill, or company..."
            aria-label="Job title, skill, or company"
            className="w-full rounded-xl border border-transparent bg-slate-50 py-3 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:outline-none"
          />
        </label>

        <label className="relative flex items-center md:col-span-3">
          <MapPin className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or Remote"
            aria-label="City or Remote"
            className="w-full rounded-xl border border-transparent bg-slate-50 py-3 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:outline-none"
          />
        </label>

        <label className="relative flex items-center md:col-span-2">
          <Briefcase className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Job type"
            className="w-full appearance-none rounded-xl border border-transparent bg-slate-50 py-3 pr-8 pl-10 text-sm text-slate-700 focus:border-indigo-300 focus:bg-white focus:outline-none"
          >
            <option value="All">All Types</option>
            <option value="Full-Time">Full-Time</option>
            <option value="Internship">Internship</option>
          </select>
        </label>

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
