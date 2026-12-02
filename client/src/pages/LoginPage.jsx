import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Lock, Mail } from 'lucide-react'
import AuthCard from '../components/auth/AuthCard'
import Button from '../components/ui/Button'
import FormInput from '../components/ui/FormInput'
import { MIN_PASSWORD_LENGTH, validateLoginForm } from '../utils/authValidation'

function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uiNotice, setUiNotice] = useState('')
  const submitTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current)
      }
    }
  }, [])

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

    if (uiNotice) {
      setUiNotice('')
    }
  }

  const handleForgotPasswordClick = () => {
    setUiNotice(
      'Forgot Password is a UI-only link on Day 2. Password reset will be enabled once backend APIs are connected.',
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const validationErrors = validateLoginForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setUiNotice('')
      return
    }

    setErrors({})
    setIsSubmitting(true)

    // Day 2 scope: demonstrate loading + validated frontend state without fake login or localStorage password storage.
    submitTimerRef.current = setTimeout(() => {
      setIsSubmitting(false)
      setUiNotice(
        'All login fields passed frontend validation. No authentication request was sent because the backend is not connected yet.',
      )
    }, 350)
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to your HireConnect account"
      bannerText={
        <>
          <strong>Day 2 Frontend Only:</strong> This form validates your inputs
          on the client. Real login with Express &amp; MongoDB will be built in a
          later stage.
        </>
      }
      footerPrompt="Don't have an account?"
      footerLinkText="Register here"
      footerLinkTo="/register"
    >
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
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
            <span>Remember me</span>
          </label>

          <button
            type="button"
            onClick={handleForgotPasswordClick}
            className="cursor-pointer text-sm font-medium text-indigo-600 transition hover:text-indigo-700 focus:outline-none focus-visible:underline"
          >
            Forgot password?
          </button>
        </div>

        {uiNotice && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-900"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
              aria-hidden="true"
            />
            <span>{uiNotice}</span>
          </div>
        )}

        <Button
          type="submit"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Validating..."
        >
          Login
        </Button>
      </form>
    </AuthCard>
  )
}

export default LoginPage
