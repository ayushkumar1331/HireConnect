import User, { PUBLIC_REGISTRATION_ROLES } from '../models/User.js'
import {
  AUTH_COOKIE_NAME,
  generateAuthToken,
  getAuthCookieOptions,
  getClearCookieOptions,
  verifyAuthToken,
} from '../utils/jwt.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const HTTP_URL_PATTERN = /^https?:\/\/.+/i
const MIN_PASSWORD_LENGTH = 8

export function formatUserResponse(user) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    headline: user.headline || '',
    bio: user.bio || '',
    location: user.location || '',
    skills: Array.isArray(user.skills) ? user.skills : [],
    companyName: user.companyName || '',
    companyWebsite: user.companyWebsite || '',
    resumeUrl: user.resumeUrl || '',
    resumeName: user.resumeName || '',
    isActive: user.isActive !== false,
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
  if (!PUBLIC_REGISTRATION_ROLES.includes(resolvedRole)) {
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

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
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
  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions())

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  })
}

/**
 * Non-401 session check used by the frontend on page load so logged-out
 * visitors do not trigger console 401 errors.
 */
export async function getSessionStatus(req, res, next) {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME]
    const authHeader = req.headers.authorization
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
    const token = cookieToken || bearerToken

    if (!token) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        user: null,
      })
    }

    let decoded
    try {
      decoded = verifyAuthToken(token)
    } catch {
      if (cookieToken) {
        res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions())
      }
      return res.status(200).json({
        success: true,
        authenticated: false,
        user: null,
      })
    }

    if (!decoded?.userId) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        user: null,
      })
    }

    const user = await User.findById(decoded.userId)
    if (!user || user.isActive === false) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        user: null,
      })
    }

    return res.status(200).json({
      success: true,
      authenticated: true,
      user: formatUserResponse(user),
    })
  } catch (error) {
    return next(error)
  }
}

function normalizeProfileSkills(skillsInput) {
  const rawList = Array.isArray(skillsInput)
    ? skillsInput
    : typeof skillsInput === 'string'
      ? skillsInput.split(',')
      : []

  const seen = new Set()
  const cleaned = []
  for (const item of rawList) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      cleaned.push(trimmed)
    }
  }
  return cleaned
}

/**
 * PATCH /api/v1/auth/profile
 * Allows authenticated users to update safe profile fields only.
 */
export async function updateProfile(req, res, next) {
  try {
    const payload = req.body || {}
    const errors = {}
    const updates = {}

    if ('fullName' in payload) {
      const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : ''
      if (!fullName || fullName.length < 2) {
        errors.fullName = 'Full name must be at least 2 characters.'
      } else if (fullName.length > 100) {
        errors.fullName = 'Full name cannot exceed 100 characters.'
      } else {
        updates.fullName = fullName
      }
    }

    const optionalTextLimits = [
      { key: 'headline', label: 'Headline', max: 120 },
      { key: 'bio', label: 'Bio', max: 1000 },
      { key: 'location', label: 'Location', max: 100 },
      { key: 'companyName', label: 'Company name', max: 100 },
    ]

    for (const spec of optionalTextLimits) {
      if (spec.key in payload) {
        const value = typeof payload[spec.key] === 'string' ? payload[spec.key].trim() : ''
        if (value.length > spec.max) {
          errors[spec.key] = `${spec.label} cannot exceed ${spec.max} characters.`
        } else {
          updates[spec.key] = value
        }
      }
    }

    if ('companyWebsite' in payload) {
      const website =
        typeof payload.companyWebsite === 'string' ? payload.companyWebsite.trim() : ''
      if (website.length > 300) {
        errors.companyWebsite = 'Company website cannot exceed 300 characters.'
      } else if (website && !HTTP_URL_PATTERN.test(website)) {
        errors.companyWebsite = 'Company website must start with http:// or https://.'
      } else {
        updates.companyWebsite = website
      }
    }

    if ('resumeUrl' in payload) {
      const resumeUrl =
        typeof payload.resumeUrl === 'string' ? payload.resumeUrl.trim() : ''
      if (resumeUrl.length > 500) {
        errors.resumeUrl = 'Resume URL cannot exceed 500 characters.'
      } else if (resumeUrl && !HTTP_URL_PATTERN.test(resumeUrl) && !resumeUrl.startsWith('/')) {
        errors.resumeUrl = 'Resume URL must start with http:// or https://.'
      } else {
        updates.resumeUrl = resumeUrl
        if (!resumeUrl) {
          updates.resumeName = ''
        }
      }
    }

    if ('skills' in payload) {
      const skills = normalizeProfileSkills(payload.skills)
      if (skills.length > 20) {
        errors.skills = 'Cannot list more than 20 skills.'
      } else {
        updates.skills = skills
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors,
      })
    }

    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Authenticated user was not found.',
      })
    }

    Object.assign(user, updates)
    await user.save()

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: formatUserResponse(user),
    })
  } catch (error) {
    return next(error)
  }
}
