import { Loader2 } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

/**
 * Guards routes requiring authentication and (optionally) specific user roles.
 */
function ProtectedRoute({ allowedRoles, children }) {
  const location = useLocation()
  const { user, isAuthenticated, isAuthLoading } = useAuth()

  if (isAuthLoading) {
    return (
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-24">
        <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-600 shadow-xs">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
          <span>Verifying your session...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    const requiredLabel = allowedRoles.join(' or ')
    return (
      <Navigate
        to="/jobs"
        state={{
          notice: `Access restricted: ${requiredLabel} account required for that page.`,
        }}
        replace
      />
    )
  }

  return children
}

export default ProtectedRoute
