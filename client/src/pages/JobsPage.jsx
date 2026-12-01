import { FilterX } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import JobCard from '../components/JobCard'
import JobSearch from '../components/JobSearch'
import { categoriesData, jobsData } from '../data/jobsData'

function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const query = searchParams.get('q') || ''
  const location = searchParams.get('location') || ''
  const type = searchParams.get('type') || 'All'
  const activeCategory = searchParams.get('category') || 'All'

  const handleSearch = ({ query: nextQuery, location: nextLocation, type: nextType }) => {
    const params = new URLSearchParams(searchParams)
    if (nextQuery) params.set('q', nextQuery)
    else params.delete('q')

    if (nextLocation) params.set('location', nextLocation)
    else params.delete('location')

    if (nextType && nextType !== 'All') params.set('type', nextType)
    else params.delete('type')

    setSearchParams(params)
  }

  const handleCategoryChange = (categoryName) => {
    const params = new URLSearchParams(searchParams)
    if (categoryName === 'All') {
      params.delete('category')
    } else {
      params.set('category', categoryName)
    }
    setSearchParams(params)
  }

  const handleClearFilters = () => {
    setSearchParams({})
  }

  const normalizedQuery = query.toLowerCase()
  const normalizedLocation = location.toLowerCase()

  const filteredJobs = jobsData.filter((job) => {
    const matchesQuery =
      !normalizedQuery ||
      job.title.toLowerCase().includes(normalizedQuery) ||
      job.company.toLowerCase().includes(normalizedQuery) ||
      job.skills.some((skill) => skill.toLowerCase().includes(normalizedQuery))

    const matchesLocation =
      !normalizedLocation ||
      job.location.toLowerCase().includes(normalizedLocation) ||
      job.workMode.toLowerCase().includes(normalizedLocation)

    const matchesType = type === 'All' || job.type === type
    const matchesCategory =
      activeCategory === 'All' || job.category === activeCategory

    return matchesQuery && matchesLocation && matchesType && matchesCategory
  })

  const hasActiveFilters =
    Boolean(query) ||
    Boolean(location) ||
    type !== 'All' ||
    activeCategory !== 'All'

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          Open Positions
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Jobs &amp; Internships
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Explore curated sample openings across engineering, design, data, and
          early-career internships.
        </p>
      </div>

      <JobSearch
        key={`${query}|${location}|${type}`}
        compact
        initialQuery={query}
        initialLocation={location}
        initialType={type}
        onSearch={handleSearch}
      />

      {/* Category filter pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleCategoryChange('All')}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            activeCategory === 'All'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          All Categories
        </button>

        {categoriesData.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => handleCategoryChange(category.name)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeCategory === category.name
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between border-b border-slate-200 pb-4">
        <p className="text-sm text-slate-600">
          Showing <span className="font-semibold text-slate-900">{filteredJobs.length}</span>{' '}
          {filteredJobs.length === 1 ? 'opportunity' : 'opportunities'}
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

      {filteredJobs.length > 0 ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No matching jobs found
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Try adjusting your keyword, location, or category filter.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-4 cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  )
}

export default JobsPage
