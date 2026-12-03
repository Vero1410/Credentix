import { Router } from 'express'
import { getVerificationHistory, verifyCertificate } from '../controllers/verification.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'

const router = Router()

router.get('/history', authenticate, getVerificationHistory)
router.get('/:certificateId', verifyCertificate)

export default router
