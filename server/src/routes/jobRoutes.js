import { Router } from 'express'
import {
  createJob,
  deleteJob,
  getAllJobs,
  getJobById,
  getMyJobs,
  reportJob,
  updateJob,
} from '../controllers/jobController.js'
import { authorizeRoles, protect } from '../middlewares/authMiddleware.js'

const router = Router()

router.get('/', getAllJobs)
router.get('/my-jobs', protect, authorizeRoles('Recruiter'), getMyJobs)
router.get('/:id', getJobById)

router.post('/', protect, authorizeRoles('Recruiter'), createJob)
router.post('/:id/report', protect, reportJob)
router.put('/:id', protect, authorizeRoles('Recruiter'), updateJob)
router.delete('/:id', protect, authorizeRoles('Recruiter'), deleteJob)

export default router
