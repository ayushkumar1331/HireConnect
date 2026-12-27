import { Router } from 'express'
import {
  getCurrentUser,
  getSessionStatus,
  loginUser,
  logoutUser,
  registerUser,
  updateProfile,
} from '../controllers/authController.js'
import { protect } from '../middlewares/authMiddleware.js'
import { createRateLimiter } from '../middlewares/securityMiddleware.js'

const router = Router()

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  message: 'Too many authentication attempts. Please wait a few minutes and try again.',
})

router.post('/register', authLimiter, registerUser)
router.post('/login', authLimiter, loginUser)
router.post('/logout', logoutUser)
router.get('/session', getSessionStatus)
router.get('/me', protect, getCurrentUser)
router.patch('/profile', protect, updateProfile)

export default router
