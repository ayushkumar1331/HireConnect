import User, { ALLOWED_ROLES } from '../models/User.js'
import {
  AUTH_COOKIE_NAME,
  generateAuthToken,
  getAuthCookieOptions,
} from '../utils/jwt.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

function formatUserResponse(user) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

function validateRegisterPayload({ fullName, email, password, role }) {
  const errors = {}
  const trimmedName = typeof fullName === 'string' ? fullName.trim() : ''
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!trimmedName) {
    errors.fullName = 'Full name is required.'
  } else if (trimmedName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address.'
  }

  if (typeof password !== 'string' || !password) {
    errors.password = 'Password is required.'
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  const resolvedRole =
    role === undefined || role === ''
      ? 'Student'
      : typeof role === 'string'
        ? role.trim()
        : role
  if (!ALLOWED_ROLES.includes(resolvedRole)) {
    errors.role = 'Role must be either Student or Recruiter.'
  }

  return {
    errors,
    sanitized: {
      fullName: trimmedName,
      email: trimmedEmail,
      password,
      role: resolvedRole,
    },
  }
}

function validateLoginPayload({ email, password }) {
  const errors = {}
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address.'
  }

  if (typeof password !== 'string' || !password) {
    errors.password = 'Password is required.'
  }

  return {
    errors,
    sanitized: {
      email: trimmedEmail,
      password,
    },
  }
}

export async function registerUser(req, res, next) {
  try {
    const { fullName, name, email, password, role } = req.body || {}
    const { errors, sanitized } = validateRegisterPayload({
      fullName: fullName ?? name,
      email,
      password,
      role,
    })

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      })
    }

    const existingUser = await User.findOne({ email: sanitized.email })
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
        errors: {
          email: 'An account with this email already exists.',
        },
      })
    }

    const user = await User.create(sanitized)
    const token = generateAuthToken({
      userId: user._id.toString(),
      role: user.role,
    })

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions())

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user: formatUserResponse(user),
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
        errors: {
          email: 'An account with this email already exists.',
        },
      })
    }

    if (error.name === 'ValidationError') {
      const fieldErrors = {}
      for (const [field, detail] of Object.entries(error.errors)) {
        fieldErrors[field] = detail.message
      }
      return res.status(400).json({
        success: false,
        message: Object.values(fieldErrors)[0] || 'Validation failed.',
        errors: fieldErrors,
      })
    }

    return next(error)
  }
}

export async function loginUser(req, res, next) {
  try {
    const { email, password, rememberMe = true } = req.body || {}
    const { errors, sanitized } = validateLoginPayload({ email, password })

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      })
    }

    const user = await User.findOne({ email: sanitized.email }).select('+password')
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      })
    }

    const isPasswordValid = await user.comparePassword(sanitized.password)
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      })
    }

    const token = generateAuthToken({
      userId: user._id.toString(),
      role: user.role,
    })

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions({ rememberMe: Boolean(rememberMe) }))

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: formatUserResponse(user),
    })
  } catch (error) {
    return next(error)
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Authenticated user was not found.',
      })
    }

    return res.status(200).json({
      success: true,
      user: formatUserResponse(user),
    })
  } catch (error) {
    return next(error)
  }
}

export function logoutUser(req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  })
}
