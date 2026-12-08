import jwt from 'jsonwebtoken'

export const AUTH_COOKIE_NAME = 'hireconnect_token'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Reads JWT configuration from environment variables and fails explicitly
 * if JWT_SECRET is not configured.
 */
export function getJwtConfig() {
  const secret = process.env.JWT_SECRET?.trim()

  if (!secret) {
    throw new Error(
      'JWT_SECRET is not set. Add a strong JWT_SECRET to server/.env before using authentication.',
    )
  }

  return {
    secret,
    expiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  }
}

export function generateAuthToken({ userId, role }) {
  const { secret, expiresIn } = getJwtConfig()

  return jwt.sign({ userId, role }, secret, {
    expiresIn,
  })
}

export function verifyAuthToken(token) {
  const { secret } = getJwtConfig()
  return jwt.verify(token, secret)
}

export function getAuthCookieOptions({ rememberMe = true } = {}) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    ...(rememberMe ? { maxAge: SEVEN_DAYS_MS } : {}),
    path: '/',
  }
}
