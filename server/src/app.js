import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import { errorHandler, notFoundHandler } from './middlewares/errorMiddleware.js'
import { sanitizeInputs, securityHeaders } from './middlewares/securityMiddleware.js'
import adminRoutes from './routes/adminRoutes.js'
import applicationRoutes from './routes/applicationRoutes.js'
import authRoutes from './routes/authRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import jobRoutes from './routes/jobRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import resumeRoutes from './routes/resumeRoutes.js'

const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean)

if (process.env.NODE_ENV !== 'production') {
  for (const devOrigin of ['http://localhost:5173', 'http://127.0.0.1:5173']) {
    if (!allowedOrigins.includes(devOrigin)) {
      allowedOrigins.push(devOrigin)
    }
  }
}

app.use(securityHeaders)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
        return callback(null, true)
      }
      const corsError = new Error('Origin not allowed by CORS policy.')
      corsError.statusCode = 403
      return callback(corsError)
    },
    credentials: true,
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use(sanitizeInputs)

function requireDatabaseConnection(req, res, next) {
  if (process.env.NODE_ENV === 'test' || mongoose.connection.readyState === 1) {
    return next()
  }

  return res.status(503).json({
    success: false,
    code: 'DATABASE_UNAVAILABLE',
    message:
      'Database connection is temporarily unavailable. Verify MongoDB Atlas Network Access (IP whitelist) and try again.',
  })
}

app.use('/api/v1', healthRoutes)
app.use('/api/v1/auth', requireDatabaseConnection, authRoutes)
app.use('/api/v1/jobs', requireDatabaseConnection, jobRoutes)
app.use('/api/v1/applications', requireDatabaseConnection, applicationRoutes)
app.use('/api/v1/resumes', requireDatabaseConnection, resumeRoutes)
app.use('/api/v1/notifications', requireDatabaseConnection, notificationRoutes)
app.use('/api/v1/admin', requireDatabaseConnection, adminRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
