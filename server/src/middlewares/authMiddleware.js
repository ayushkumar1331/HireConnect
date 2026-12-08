import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js'

function extractTokenFromRequest(req) {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME]
  if (cookieToken) {
    return cookieToken
  }

  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }

  return null
}

/**
 * Verifies the JWT from the HTTP-only cookie (or Bearer header fallback)
 * and attaches { id, role } to req.user.
 */
export function protect(req, res, next) {
  const token = extractTokenFromRequest(req)

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.',
    })
  }

  try {
    const decoded = verifyAuthToken(token)
    if (!decoded?.userId || !decoded?.role) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.',
      })
    }

    req.user = {
      id: decoded.userId,
      role: decoded.role,
    }
    return next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired. Please log in again.',
      })
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.',
      })
    }

    return next(error)
  }
}

/**
 * Role-based authorization middleware.
 * Must run after `protect` so `req.user` is populated from the verified JWT.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      })
    }

    return next()
  }
}
