import { chmod, mkdir } from 'node:fs/promises'
import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { temporaryDocumentDirectory } from '../services/document-storage.js'

const MAX_FILE_SIZE = 10 * 1024 * 1024

const upload = multer({
  storage: multer.diskStorage({
    destination(_request, _file, callback) {
      mkdir(temporaryDocumentDirectory, { recursive: true, mode: 0o700 })
        .then(() => chmod(temporaryDocumentDirectory, 0o700))
        .then(() => callback(null, temporaryDocumentDirectory))
        .catch(callback)
    },
    filename(_request, _file, callback) {
      callback(null, randomUUID())
    },
  }),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 0,
    parts: 1,
  },
})

export function receiveDocument(request, response, next) {
  upload.single('document')(request, response, (error) => {
    if (!error) return next()
    if (error instanceof multer.MulterError) {
      const oversized = error.code === 'LIMIT_FILE_SIZE'
      return response.status(oversized ? 413 : 400).json({
        error: oversized
          ? 'Document exceeds the 10 MB size limit'
          : 'Invalid document upload',
      })
    }
    return next(error)
  })
}

export { MAX_FILE_SIZE }
