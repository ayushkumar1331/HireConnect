import {
  BarChart3,
  Cloud,
  Code2,
  GraduationCap,
  Layout,
  Megaphone,
  Palette,
  Smartphone,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { categoriesData } from '../data/jobsData'

const categoryIconMap = {
  'software-engineering': Code2,
  'frontend-ui': Layout,
  'data-ai': BarChart3,
  'product-design': Palette,
  'devops-cloud': Cloud,
  internships: GraduationCap,
  marketing: Megaphone,
  'mobile-dev': Smartphone,
}

function Categories() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Browse by Domain
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Popular Job &amp; Internship Categories
          </h2>
        </div>
        <Link
          to="/jobs"
          className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
        >
          Explore all openings &rarr;
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {categoriesData.map((category) => {
          const IconComponent = categoryIconMap[category.id] || Code2
          const targetUrl =
            category.id === 'internships'
              ? '/jobs?jobType=Internship'
              : `/jobs?title=${encodeURIComponent(category.name.split(' ')[0])}`

          return (
            <Link
              key={category.id}
              to={targetUrl}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                  <IconComponent className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {category.openings} roles
                </span>
              </div>

              <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-indigo-600">
                {category.name}
              </h3>
              <p className="mt-1 text-sm text-slate-500">{category.description}</p>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default Categories
