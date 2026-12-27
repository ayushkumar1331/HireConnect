import { Router } from 'express'
import {
  getAdminOverview,
  getAllJobsAdmin,
  getAllUsersAdmin,
  removeJobAdmin,
  toggleUserActiveStatus,
} from '../controllers/adminController.js'
import { authorizeRoles, protect } from '../middlewares/authMiddleware.js'

const router = Router()

router.use(protect, authorizeRoles('Admin'))

router.get('/overview', getAdminOverview)
router.get('/users', getAllUsersAdmin)
router.patch('/users/:userId/status', toggleUserActiveStatus)
router.get('/jobs', getAllJobsAdmin)
router.delete('/jobs/:jobId', removeJobAdmin)

export default router
