import { Info } from 'lucide-react'
import { Link } from 'react-router-dom'

/**
 * Shared card layout for Login and Register pages.
 */
function AuthCard({
  title,
  subtitle,
  bannerText,
  footerPrompt,
  footerLinkText,
  footerLinkTo,
  children,
}) {
  return (
    <section className="mx-auto flex max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
        </div>

        {bannerText && (
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <p>{bannerText}</p>
          </div>
        )}

        {children}

        <p className="mt-6 text-center text-sm text-slate-600">
          {footerPrompt}{' '}
          <Link
            to={footerLinkTo}
            className="font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            {footerLinkText}
          </Link>
        </p>
      </div>
    </section>
  )
}

export default AuthCard
