import { Router } from 'express'
import {
  createCertificate,
  getCertificate,
  listCertificates,
  revokeCertificate,
} from '../controllers/certificate.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'

const router = Router()

router.use(authenticate)
router.post('/', createCertificate)
router.get('/', listCertificates)
router.get('/:id', getCertificate)
router.patch('/:id/revoke', revokeCertificate)

export default router
