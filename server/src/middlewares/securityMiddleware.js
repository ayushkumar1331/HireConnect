/**
 * Adds defensive security headers to every HTTP response.
 */
export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader('X-XSS-Protection', '0')
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
  next()
}

function stripDollarKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripDollarKeys)
  }
  if (value && typeof value === 'object' && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    const clean = {}
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue
      }
      clean[key] = stripDollarKeys(val)
    }
    return clean
  }
  return value
}

/**
 * Prevents MongoDB operator injection ($gt, $ne, etc.) in JSON request bodies.
 * Note: In Express 5, `req.query` is a read-only getter returning a fresh object
 * on each access, so controllers validate query values as strings via helpers
 * such as `getQueryString()` rather than relying on in-place mutation here.
 */
export function sanitizeInputs(req, res, next) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    req.body = stripDollarKeys(req.body)
  }

  next()
}

/**
 * Lightweight sliding-window in-memory rate limiter for sensitive endpoints.
 */
export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxRequests = 30,
  message = 'Too many requests. Please try again later.',
  skipInTest = true,
} = {}) {
  const hits = new Map()

  return (req, res, next) => {
    if (skipInTest && process.env.NODE_ENV === 'test') {
      return next()
    }

    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown'
    const now = Date.now()
    const windowStart = now - windowMs

    const timestamps = (hits.get(clientIp) || []).filter((ts) => ts > windowStart)
    if (timestamps.length >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000))
      res.setHeader('Retry-After', String(retryAfterSeconds))
      return res.status(429).json({
        success: false,
        message,
      })
    }

    timestamps.push(now)
    hits.set(clientIp, timestamps)

    // Keep memory bounded if many unique IPs hit the server.
    if (hits.size > 5000) {
      for (const [ip, list] of hits.entries()) {
        if (list.every((ts) => ts <= windowStart)) {
          hits.delete(ip)
        }
      }
    }

    return next()
  }
}
