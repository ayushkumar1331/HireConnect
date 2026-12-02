export const MIN_PASSWORD_LENGTH = 8

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Validates standard email syntax without overly restrictive domain rules.
 */
export function isValidEmail(email) {
  return EMAIL_PATTERN.test(email.trim())
}

/**
 * Validates Login form values and returns an errors map keyed by field name.
 */
export function validateLoginForm({ email, password }) {
  const errors = {}
  const trimmedEmail = email.trim()

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  return errors
}

/**
 * Validates Registration form values and returns an errors map keyed by field name.
 */
export function validateRegisterForm({
  fullName,
  email,
  password,
  confirmPassword,
  role,
  acceptedTerms,
}) {
  const errors = {}
  const trimmedName = fullName.trim()
  const trimmedEmail = email.trim()

  if (!trimmedName) {
    errors.fullName = 'Full name is required.'
  } else if (trimmedName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  if (!role) {
    errors.role = 'Please choose your account role.'
  }

  if (!acceptedTerms) {
    errors.acceptedTerms = 'You must accept the Terms and Conditions to continue.'
  }

  return errors
}
