import { rm } from 'node:fs/promises'
import { prisma } from '../lib/prisma.js'
import { identifyDocument } from '../services/document-validation.js'
import { removeStoredDocument, storeUploadedDocument } from '../services/document-storage.js'

export async function uploadDocument(request, response, next) {
  if (!request.file) {
    return response.status(400).json({ error: 'Select a document to upload' })
  }

  let temporaryPath = request.file.path
  let storedDocument
  try {
    const mimeType = await identifyDocument(temporaryPath)
    if (!mimeType) {
      return response.status(400).json({
        error: 'Unsupported or invalid document. Upload a valid PDF, PNG, or JPEG file.',
      })
    }

    storedDocument = await storeUploadedDocument(
      temporaryPath,
      request.organization.id,
      mimeType,
    )
    temporaryPath = null

    const document = await prisma.uploadedDocument.create({
      data: {
        organizationId: request.organization.id,
        storageKey: storedDocument.storageKey,
        mimeType,
        sizeBytes: request.file.size,
      },
      select: {
        id: true,
        mimeType: true,
        sizeBytes: true,
        status: true,
        createdAt: true,
      },
    })

    return response.status(201).json({
      document,
      message: 'Document received and is awaiting analysis.',
    })
  } catch (error) {
    if (storedDocument) {
      try {
        await removeStoredDocument(request.organization.id, storedDocument.storageKey)
      } catch (cleanupError) {
        return next(new AggregateError([error, cleanupError], 'Document upload cleanup failed'))
      }
    }
    return next(error)
  } finally {
    if (temporaryPath) {
      await rm(temporaryPath, { force: true })
    }
  }
}
