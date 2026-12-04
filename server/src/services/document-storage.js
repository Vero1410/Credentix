import { createHash, randomUUID } from 'node:crypto'
import { chmod, mkdir, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const documentStorageDirectory = fileURLToPath(
  new URL('../../var/document-uploads/', import.meta.url),
)
export const temporaryDocumentDirectory = path.join(documentStorageDirectory, '.staging')

const FILE_EXTENSION_BY_TYPE = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
}

function organizationDirectory(organizationId) {
  const organizationKey = createHash('sha256').update(organizationId).digest('hex')
  return path.join(documentStorageDirectory, organizationKey)
}

export async function storeUploadedDocument(temporaryPath, organizationId, mimeType) {
  const extension = FILE_EXTENSION_BY_TYPE[mimeType]
  if (!extension) {
    throw new Error('Unsupported document type')
  }

  const directory = organizationDirectory(organizationId)
  await mkdir(directory, { recursive: true, mode: 0o700 })
  await chmod(directory, 0o700)
  const storageKey = `${randomUUID()}${extension}`
  const storedPath = path.join(directory, storageKey)
  try {
    await rename(temporaryPath, storedPath)
    await chmod(storedPath, 0o600)
  } catch (error) {
    await rm(storedPath, { force: true })
    throw error
  }

  return { storageKey, storedPath }
}

export async function removeStoredDocument(organizationId, storageKey) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|png|jpg)$/.test(storageKey)) {
    throw new Error('Invalid document storage key')
  }
  await rm(path.join(organizationDirectory(organizationId), storageKey), { force: true })
}
