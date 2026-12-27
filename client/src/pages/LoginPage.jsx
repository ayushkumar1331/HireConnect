import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Lock, Mail } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthCard from '../components/auth/AuthCard'
import Button from '../components/ui/Button'
import FormInput from '../components/ui/FormInput'
import { useAuth } from '../context/useAuth'
import { MIN_PASSWORD_LENGTH, validateLoginForm } from '../utils/authValidation'

function getPostAuthRoute(user, fromPath) {
  if (fromPath && fromPath !== '/login' && fromPath !== '/register') {
    return fromPath
  }
  if (user?.role === 'Admin') return '/admin/dashboard'
  if (user?.role === 'Recruiter') return '/recruiter/dashboard'
  return '/student/dashboard'
}

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated, login } = useAuth()

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: true,
  })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const redirectTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  if (isAuthenticated && !successMessage) {
    return (
      <Navigate
        to={getPostAuthRoute(user, location.state?.from)}
        replace
      />
    )
  }

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    const nextValue = type === 'checkbox' ? checked : value

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }))

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }

    if (serverError) {
      setServerError('')
    }

    if (successMessage) {
      setSuccessMessage('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validateLoginForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setServerError('')
      setSuccessMessage('')
      return
    }

    setErrors({})
    setServerError('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      const response = await login({
        email: formData.email.trim(),
        password: formData.password,
        rememberMe: formData.rememberMe,
      })

      setSuccessMessage(
        `${response?.message || 'Login successful.'} Redirecting to your workspace...`,
      )

      const targetRoute = getPostAuthRoute(response?.user, location.state?.from)
      redirectTimerRef.current = setTimeout(() => {
        navigate(targetRoute, { replace: true })
      }, 650)
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors)
      }
      setServerError(error.message || 'Unable to log in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to your HireConnect account"
      footerPrompt="Don't have an account?"
      footerLinkText="Register here"
      footerLinkTo="/register"
    >
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <span>{serverError}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{successMessage}</span>
          </div>
        )}

        <FormInput
          id="login-email"
          name="email"
          type="email"
          label="Email address"
          value={formData.email}
          onChange={handleChange}
          placeholder="you@example.com"
          autoComplete="email"
          icon={Mail}
          error={errors.email}
        />

        <FormInput
          id="login-password"
          name="password"
          type="password"
          label="Password"
          value={formData.password}
          onChange={handleChange}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          autoComplete="current-password"
          icon={Lock}
          enablePasswordToggle
          error={errors.password}
        />

        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="login-remember"
            className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600 select-none"
          >
            <input
              id="login-remember"
              name="rememberMe"
              type="checkbox"
              checked={formData.rememberMe}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Keep me signed in for 7 days</span>
          </label>
        </div>

        <Button
          type="submit"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Signing in..."
        >
          Login
        </Button>
      </form>
    </AuthCard>
  )
}

export default LoginPage
