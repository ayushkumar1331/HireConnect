import { BriefcaseBusiness } from 'lucide-react'
import { Link } from 'react-router-dom'

const currentYear = new Date().getFullYear()

function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <BriefcaseBusiness className="h-5 w-5" />
              </span>
              <span>HireConnect</span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              A modern job and internship portal connecting students, graduates,
              and early-career builders with curated tech and product teams.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="transition hover:text-white">
                  Browse All Jobs
                </Link>
              </li>
              <li>
                <Link
                  to="/jobs?type=Internship"
                  className="transition hover:text-white"
                >
                  Internships
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="transition hover:text-white">
                  Candidate &amp; Recruiter Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-white">
                  Create an Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {currentYear} HireConnect. Built with the MERN Stack.</p>
          <p>MongoDB &bull; Express.js &bull; React &bull; Node.js</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
