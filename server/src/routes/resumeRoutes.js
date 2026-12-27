import express, { Router } from 'express'
import { uploadStudentResume } from '../controllers/resumeController.js'
import { authorizeRoles, protect } from '../middlewares/authMiddleware.js'
import { createRateLimiter } from '../middlewares/securityMiddleware.js'

const router = Router()

const uploadLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many resume upload attempts. Please try again later.',
})

router.post(
  '/upload',
  protect,
  authorizeRoles('Student'),
  uploadLimiter,
  express.raw({
    type: ['application/pdf', 'application/octet-stream'],
    limit: '6mb',
  }),
  uploadStudentResume,
)

export default router
