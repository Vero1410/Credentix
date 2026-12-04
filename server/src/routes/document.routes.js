import { Router } from 'express'
import { uploadDocument } from '../controllers/document.controller.js'
import { receiveDocument } from '../middleware/document-upload.middleware.js'
import { authenticate } from '../middleware/auth.middleware.js'

const router = Router()

router.use(authenticate)
router.post('/', receiveDocument, uploadDocument)

export default router
