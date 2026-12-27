import { Router } from 'express'
import {
  applyForJob,
  getJobApplicants,
  getMyApplications,
  updateApplicationStatus,
} from '../controllers/applicationController.js'
import { authorizeRoles, protect } from '../middlewares/authMiddleware.js'

const router = Router()

router.get('/my-applications', protect, authorizeRoles('Student'), getMyApplications)
router.get('/job/:jobId', protect, authorizeRoles('Recruiter'), getJobApplicants)
router.post('/:jobId', protect, authorizeRoles('Student'), applyForJob)
router.patch(
  '/:applicationId/status',
  protect,
  authorizeRoles('Recruiter'),
  updateApplicationStatus,
)

export default router
