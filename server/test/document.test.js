import 'dotenv/config'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { after, test } from 'node:test'
import { mkdir, readFile, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { deflateSync } from 'node:zlib'
import jwt from 'jsonwebtoken'
import jpeg from 'jpeg-js'
import request from 'supertest'
import app from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { MAX_FILE_SIZE } from '../src/middleware/document-upload.middleware.js'
import {
  documentStorageDirectory,
  removeStoredDocument,
  temporaryDocumentDirectory,
} from '../src/services/document-storage.js'

const password = 'DocumentPass123!'
const suffix = `${process.pid}-${Date.now()}`
const uploadedDocumentIds = []
const testOrganizationIds = []
let organizationToken
let organizationId
let otherOrganizationToken
let otherOrganizationId

function crc32(contents) {
  let crc = 0xffffffff
  for (const byte of contents) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type)
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])))
  return Buffer.concat([length, typeBytes, data, checksum])
}

function validPng() {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(1, 0)
  header.writeUInt32BE(1, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(Buffer.from([0, 0, 0, 0, 0]))),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function malformedJpeg() {
  return Buffer.from(
    '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd3eHl6DhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVnaGlqc3R1dnd3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD7V/Z2+C3w91v9n74ZajqPgTwzf6heeF9MuLm7utHt5JZ5XtImd3dkJZmJJJJySSTRRRXyOL/3ip/if5nwmO/3qr/il+bP/9k=',
    'base64',
  )
}

function validJpeg() {
  const data = Buffer.from([
    255, 0, 0, 255, 0, 255, 0, 255,
    0, 0, 255, 255, 255, 255, 255, 255,
  ])
  return jpeg.encode({ data, width: 2, height: 2 }, 80).data
}

function validPdf() {
  let contents = '%PDF-1.4\n'
  const offsets = []
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1 1] /Resources << >> >>',
  ]
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(contents))
    contents += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xrefOffset = Buffer.byteLength(contents)
  contents += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) contents += `${String(offset).padStart(10, '0')} 00000 n \n`
  contents += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(contents)
}

async function register(label) {
  const email = `${label}-${suffix}@example.com`
  const response = await request(app).post('/api/auth/register').send({
    organizationName: `${label} Organization ${suffix}`,
    adminName: `${label} Admin`,
    email,
    password,
  })
  assert.equal(response.status, 201)
  testOrganizationIds.push(response.body.organization.id)
  return { token: response.body.accessToken, id: response.body.organization.id }
}

function postDocument(token, buffer, filename, contentType) {
  let upload = request(app).post('/api/documents')
  if (token) upload = upload.set('Authorization', `Bearer ${token}`)
  return upload.attach('document', buffer, { filename, contentType })
}

after(async () => {
  try {
    assert.deepEqual(await readdir(temporaryDocumentDirectory), [])
    for (const id of uploadedDocumentIds) {
      const document = await prisma.uploadedDocument.findUnique({
        where: { id },
        select: { organizationId: true, storageKey: true },
      })
      if (document) {
        await removeStoredDocument(document.organizationId, document.storageKey)
        await prisma.uploadedDocument.delete({ where: { id } })
      }
    }
    for (const id of testOrganizationIds) {
      const directory = path.join(
        documentStorageDirectory,
        createHash('sha256').update(id).digest('hex'),
      )
      await rm(directory, { recursive: true, force: true })
    }
    await prisma.$disconnect()
  } catch (error) {
    console.error('Document test cleanup failed:', error)
    throw error
  }
})

test('document upload requires authentication', async () => {
  const response = await postDocument(null, validPdf(), 'certificate.pdf', 'application/pdf')
  assert.equal(response.status, 401)
})

test('valid PDF, PNG, and JPEG uploads are organization-scoped and await analysis', async () => {
  const first = await register(`document-owner-${suffix}`)
  organizationToken = first.token
  organizationId = first.id
  const second = await register(`document-other-${suffix}`)
  otherOrganizationToken = second.token
  otherOrganizationId = second.id

  const cases = [
    [validPdf(), 'certificate.pdf', 'application/pdf'],
    [validPng(), 'certificate.png', 'image/png'],
    [validJpeg(), 'certificate.jpg', 'image/jpeg'],
  ]

  for (const [contents, filename, clientType] of cases) {
    const response = await postDocument(organizationToken, contents, filename, clientType)
    assert.equal(response.status, 201, JSON.stringify(response.body))
    assert.equal(response.body.document.mimeType, clientType)
    assert.equal(response.body.document.sizeBytes, contents.length)
    assert.equal(response.body.document.status, 'AWAITING_ANALYSIS')
    assert.match(response.body.message, /awaiting analysis/i)
    assert.equal(JSON.stringify(response.body).includes('storageKey'), false)
    assert.equal(JSON.stringify(response.body).includes('storedPath'), false)

    const record = await prisma.uploadedDocument.findUnique({
      where: { id: response.body.document.id },
    })
    uploadedDocumentIds.push(record.id)
    assert.equal(record.organizationId, organizationId)
    assert.equal(record.mimeType, clientType)
    assert.match(record.storageKey, /^[0-9a-f-]{36}\.(pdf|png|jpg)$/)

    const privateDirectory = path.join(
      documentStorageDirectory,
      createHash('sha256').update(organizationId).digest('hex'),
    )
    const storedContents = await readFile(path.join(privateDirectory, record.storageKey))
    assert.deepEqual(storedContents, contents)
  }

  const otherOrganizationDocuments = await prisma.uploadedDocument.findMany({
    where: { organizationId: otherOrganizationId },
  })
  assert.equal(otherOrganizationDocuments.length, 0)

  const crossOrganizationRead = await request(app)
    .get(`/api/documents/${uploadedDocumentIds[0]}`)
    .set('Authorization', `Bearer ${otherOrganizationToken}`)
  assert.equal(crossOrganizationRead.status, 404)
})

test('server identifies document content instead of trusting filename and MIME type', async () => {
  const response = await postDocument(
    organizationToken,
    validPng(),
    'certificate.pdf',
    'application/pdf',
  )

  assert.equal(response.status, 201)
  assert.equal(response.body.document.mimeType, 'image/png')
  uploadedDocumentIds.push(response.body.document.id)
})

test('unsupported and corrupted files are rejected without retaining temporary data', async () => {
  const unsupported = await postDocument(
    organizationToken,
    Buffer.from('<html>not a document</html>'),
    'certificate.html',
    'text/html',
  )
  assert.equal(unsupported.status, 400)

  const corruptedPdf = await postDocument(
    organizationToken,
    Buffer.from('%PDF-1.4\nstartxref\n0\n%%EOF'),
    'corrupted.pdf',
    'application/pdf',
  )
  assert.equal(corruptedPdf.status, 400)

  const corruptedPng = validPng()
  corruptedPng[corruptedPng.length - 5] ^= 0xff
  const corrupted = await postDocument(
    organizationToken,
    corruptedPng,
    'corrupted.png',
    'image/png',
  )
  assert.equal(corrupted.status, 400)

  const malformed = await postDocument(
    organizationToken,
    malformedJpeg(),
    'malformed.jpg',
    'image/jpeg',
  )
  assert.equal(malformed.status, 400)

  const truncatedJpeg = await postDocument(
    organizationToken,
    validJpeg().subarray(0, -2),
    'truncated.jpg',
    'image/jpeg',
  )
  assert.equal(truncatedJpeg.status, 400)
})

test('oversized uploads are rejected and temporary files are cleaned up', async () => {
  const response = await postDocument(
    organizationToken,
    Buffer.alloc(MAX_FILE_SIZE + 1),
    'oversized.pdf',
    'application/pdf',
  )
  assert.equal(response.status, 413)
})

test('storage is cleaned up when document metadata persistence fails', async () => {
  const unknownOrganizationId = '00000000-0000-4000-8000-000000000001'
  const token = jwt.sign(
    {
      organizationId: unknownOrganizationId,
      email: 'unknown@example.com',
      jti: `upload-cleanup-${suffix}`,
    },
    process.env.JWT_SECRET,
    { expiresIn: '5m', issuer: 'credentix', algorithm: 'HS256' },
  )
  const organizationDirectory = path.join(
    documentStorageDirectory,
    createHash('sha256').update(unknownOrganizationId).digest('hex'),
  )
  await mkdir(organizationDirectory, { recursive: true })

  const response = await postDocument(token, validPdf(), 'certificate.pdf', 'application/pdf')

  assert.equal(response.status, 500)
  assert.equal('storedPath' in response.body, false)
  assert.deepEqual(await readdir(organizationDirectory), [])
  await rm(organizationDirectory, { recursive: true, force: true })
})
