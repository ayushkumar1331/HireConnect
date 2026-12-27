import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  GraduationCap,
  Lock,
  Mail,
  User,
} from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import AuthCard from '../components/auth/AuthCard'
import Button from '../components/ui/Button'
import FormInput from '../components/ui/FormInput'
import { useAuth } from '../context/useAuth'
import { MIN_PASSWORD_LENGTH, validateRegisterForm } from '../utils/authValidation'

const roles = [
  {
    id: 'Student',
    label: 'Student',
    description: 'Looking for jobs & internships',
    icon: GraduationCap,
  },
  {
    id: 'Recruiter',
    label: 'Recruiter',
    description: 'Hiring talent for a team',
    icon: BriefcaseBusiness,
  },
]

function RegisterPage() {
  const navigate = useNavigate()
  const { user, isAuthenticated, register } = useAuth()

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Student',
    acceptedTerms: false,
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
    const target =
      user?.role === 'Admin'
        ? '/admin/dashboard'
        : user?.role === 'Recruiter'
          ? '/recruiter/dashboard'
          : '/student/dashboard'
    return <Navigate to={target} replace />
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

    if ((name === 'password' || name === 'confirmPassword') && errors.confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: '' }))
    }

    if (serverError) {
      setServerError('')
    }

    if (successMessage) {
      setSuccessMessage('')
    }
  }

  const handleRoleSelect = (selectedRole) => {
    setFormData((prev) => ({
      ...prev,
      role: selectedRole,
    }))

    if (errors.role) {
      setErrors((prev) => ({ ...prev, role: '' }))
    }

    if (serverError) {
      setServerError('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validateRegisterForm(formData)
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
      const response = await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
      })

      setSuccessMessage(
        `${response?.message || 'Registration successful.'} Setting up your workspace...`,
      )

      const nextRoute =
        response?.user?.role === 'Recruiter' ? '/recruiter/dashboard' : '/jobs'
      redirectTimerRef.current = setTimeout(() => {
        navigate(nextRoute, { replace: true })
      }, 650)
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors)
      }
      setServerError(error.message || 'Unable to create account. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Join HireConnect as a Student or Recruiter"
      footerPrompt="Already have an account?"
      footerLinkText="Sign in"
      footerLinkTo="/login"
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

        <div>
          <span
            id="register-role-label"
            className="block text-sm font-medium text-slate-700"
          >
            Select your role
          </span>
          <div
            role="radiogroup"
            aria-labelledby="register-role-label"
            className="mt-1.5 grid grid-cols-2 gap-2.5"
          >
            {roles.map((item) => {
              const RoleIcon = item.icon
              const isSelected = formData.role === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleRoleSelect(item.id)}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                      isSelected ? 'text-indigo-700' : 'text-slate-800'
                    }`}
                  >
                    <RoleIcon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </span>
                  <span className="mt-0.5 text-xs text-slate-500">
                    {item.description}
                  </span>
                </button>
              )
            })}
          </div>
          {errors.role && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.role}
            </p>
          )}
        </div>

        <FormInput
          id="register-full-name"
          name="fullName"
          type="text"
          label="Full name"
          value={formData.fullName}
          onChange={handleChange}
          placeholder="Aarav Sharma"
          autoComplete="name"
          icon={User}
          error={errors.fullName}
        />

        <FormInput
          id="register-email"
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
          id="register-password"
          name="password"
          type="password"
          label="Password"
          value={formData.password}
          onChange={handleChange}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          autoComplete="new-password"
          icon={Lock}
          enablePasswordToggle
          hint={`Must be at least ${MIN_PASSWORD_LENGTH} characters long.`}
          error={errors.password}
        />

        <FormInput
          id="register-confirm-password"
          name="confirmPassword"
          type="password"
          label="Confirm password"
          value={formData.confirmPassword}
          onChange={handleChange}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          icon={Lock}
          enablePasswordToggle
          error={errors.confirmPassword}
        />

        <div>
          <label
            htmlFor="register-terms"
            className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-600 select-none"
          >
            <input
              id="register-terms"
              name="acceptedTerms"
              type="checkbox"
              checked={formData.acceptedTerms}
              onChange={handleChange}
              aria-invalid={Boolean(errors.acceptedTerms)}
              aria-describedby={errors.acceptedTerms ? 'register-terms-error' : undefined}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="leading-snug">
              I agree to the{' '}
              <span className="font-medium text-slate-900">Terms and Conditions</span>{' '}
              and Privacy Policy.
            </span>
          </label>
          {errors.acceptedTerms && (
            <p
              id="register-terms-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-600"
            >
              {errors.acceptedTerms}
            </p>
          )}
        </div>

        <Button
          type="submit"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Creating account..."
        >
          Register
        </Button>
      </form>
    </AuthCard>
  )
}

export default RegisterPage
