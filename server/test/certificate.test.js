import 'dotenv/config'
import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'
import app from '../src/app.js'
import { generateCertificateHash, generateCertificateId } from '../src/lib/certificate.js'
import { prisma } from '../src/lib/prisma.js'

const password = 'CertificatePass123!'
const suffix = `${process.pid}-${Date.now()}`
let firstToken
let secondToken
let firstCertificate
let firstOrganizationEmail
let secondOrganizationEmail

async function registerOrganization(label) {
  const email = `${label.toLowerCase().replace(/\s+/g, '-')}-${suffix}@example.com`
  const response = await request(app).post('/api/auth/register').send({
    organizationName: `${label} Organization ${suffix}`,
    adminName: `${label} Administrator`,
    email,
    password,
  })
  assert.equal(response.status, 201)
  return { token: response.body.accessToken, email }
}

test('successful certificate creation generates ID, hash, and QR code', async () => {
  const first = await registerOrganization('Certificate First')
  firstToken = first.token
  firstOrganizationEmail = first.email

  const response = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: 'Ada Lovelace',
      recipientEmail: 'ada@example.com',
      courseName: 'Secure Systems',
      issuedAt: '2026-12-03',
      description: 'Completed with distinction',
      certificateId: 'client-controlled-id',
      sha256Hash: 'client-controlled-hash',
    })

  assert.equal(response.status, 201)
  firstCertificate = response.body.certificate
  assert.match(firstCertificate.certificateId, /^[0-9a-f]{32}$/)
  assert.match(firstCertificate.sha256Hash, /^[0-9a-f]{64}$/)
  assert.match(firstCertificate.qrCodeDataUrl, /^data:image\/png;base64,/)
  assert.equal(firstCertificate.verificationUrl.includes(firstCertificate.certificateId), true)
  assert.notEqual(firstCertificate.certificateId, 'client-controlled-id')
  assert.notEqual(firstCertificate.sha256Hash, 'client-controlled-hash')
  assert.equal(firstCertificate.recipientEmail, 'ada@example.com')
})

test('certificate utility generates unique IDs and deterministic hashes', () => {
  const firstId = generateCertificateId()
  const secondId = generateCertificateId()
  assert.notEqual(firstId, secondId)

  const data = {
    organizationId: 'org-1',
    recipientName: 'Ada Lovelace',
    courseName: 'Secure Systems',
  }
  assert.equal(
    generateCertificateHash(data),
    generateCertificateHash({
      courseName: 'Secure Systems',
      recipientName: 'Ada Lovelace',
      organizationId: 'org-1',
    }),
  )
  assert.match(generateCertificateHash(data), /^[0-9a-f]{64}$/)
})

test('certificate creation requires authentication', async () => {
  const response = await request(app).post('/api/certificates').send({
    recipientName: 'Unauthorized Recipient',
    recipientEmail: 'unauthorized@example.com',
    courseName: 'Unauthorized Course',
    issuedAt: '2026-12-03',
  })

  assert.equal(response.status, 401)
})

test('certificate listing is limited to the authenticated organization', async () => {
  const second = await registerOrganization('Certificate Second')
  secondToken = second.token
  secondOrganizationEmail = second.email

  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${secondToken}`)
    .send({
      recipientName: 'Grace Hopper',
      recipientEmail: 'grace@example.com',
      courseName: 'Compiler Engineering',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  const firstList = await request(app)
    .get('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
  assert.equal(firstList.status, 200)
  assert.equal(firstList.body.certificates.every((item) => item.organizationId !== undefined), true)
  assert.equal(firstList.body.certificates.some((item) => item.certificateId === created.body.certificate.certificateId), false)

  const secondList = await request(app)
    .get('/api/certificates')
    .set('Authorization', `Bearer ${secondToken}`)
  assert.equal(secondList.status, 200)
  assert.equal(secondList.body.certificates.some((item) => item.certificateId === created.body.certificate.certificateId), true)
})

test('certificate retrieval enforces organization ownership', async () => {
  const response = await request(app)
    .get(`/api/certificates/${firstCertificate.certificateId}`)
    .set('Authorization', `Bearer ${secondToken}`)

  assert.equal(response.status, 404)
})

test('certificate retrieval succeeds for the owning organization', async () => {
  const response = await request(app)
    .get(`/api/certificates/${firstCertificate.certificateId}`)
    .set('Authorization', `Bearer ${firstToken}`)

  assert.equal(response.status, 200)
  assert.equal(response.body.certificate.certificateId, firstCertificate.certificateId)
  assert.match(response.body.certificate.qrCodeDataUrl, /^data:image\/png;base64,/)
})

test('certificate creation rejects invalid input', async () => {
  const response = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: '',
      recipientEmail: 'not-an-email',
      courseName: '',
      issuedAt: 'not-a-date',
    })

  assert.equal(response.status, 400)
})

test('public verification accepts a valid certificate without JWT', async () => {
  const response = await request(app).get(`/api/verify/${firstCertificate.certificateId}`)

  assert.equal(response.status, 200)
  assert.equal(response.body.certificateId, firstCertificate.certificateId)
  assert.equal(response.body.recipientName, 'Ada Lovelace')
  assert.equal(response.body.courseName, 'Secure Systems')
  assert.equal(response.body.status, 'VALID')
  assert.equal(typeof response.body.issuingOrganization, 'string')
  assert.equal(typeof response.body.issueDate, 'string')
  assert.equal(typeof response.body.verifiedAt, 'string')
  assert.equal('organizationId' in response.body, false)
  assert.equal('recipientEmail' in response.body, false)
  assert.equal('sha256Hash' in response.body, false)
})

test('public verification rejects an unknown certificate ID', async () => {
  const unknownId = `missing-${Date.now()}`
  const response = await request(app).get(`/api/verify/${unknownId}`)

  assert.equal(response.status, 404)
  assert.equal(response.body.status, 'INVALID')
  assert.equal(response.body.certificateId, unknownId)
  assert.equal(typeof response.body.verifiedAt, 'string')
})

test('public verification reports a revoked certificate', async () => {
  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: 'Revoked Recipient',
      recipientEmail: 'revoked@example.com',
      courseName: 'Revocation Test',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  await prisma.certificate.update({
    where: { id: created.body.certificate.id },
    data: { revokedAt: new Date('2026-12-03T12:00:00.000Z') },
  })

  const response = await request(app).get(`/api/verify/${created.body.certificate.certificateId}`)
  assert.equal(response.status, 200)
  assert.equal(response.body.status, 'REVOKED')
})

test('public verification detects a hash mismatch', async () => {
  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: 'Integrity Recipient',
      recipientEmail: 'integrity@example.com',
      courseName: 'Integrity Test',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  await prisma.certificate.update({
    where: { id: created.body.certificate.id },
    data: { sha256Hash: '0'.repeat(64) },
  })

  const response = await request(app).get(`/api/verify/${created.body.certificate.certificateId}`)
  assert.equal(response.status, 422)
  assert.equal(response.body.status, 'INVALID')
})

test('verification attempts create history records', async () => {
  const before = await prisma.verificationLog.count()
  await request(app).get(`/api/verify/${firstCertificate.certificateId}`)
  await request(app).get(`/api/verify/missing-history-${Date.now()}`)
  const after = await prisma.verificationLog.count()

  assert.equal(after, before + 2)
  const validLog = await prisma.verificationLog.findFirst({
    where: { searchedCertificateId: firstCertificate.certificateId },
    orderBy: { verifiedAt: 'desc' },
  })
  assert.equal(validLog.result, 'VALID')
  assert.notEqual(validLog.certificateRecordId, null)
})

test('organization can revoke its own certificate with a reason', async () => {
  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: 'Revoke API Recipient',
      recipientEmail: 'revoke-api@example.com',
      courseName: 'Revocation API Test',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  const originalId = created.body.certificate.certificateId
  const originalHash = created.body.certificate.sha256Hash
  const response = await request(app)
    .patch(`/api/certificates/${originalId}/revoke`)
    .set('Authorization', `Bearer ${firstToken}`)
    .send({ reason: 'Course eligibility changed' })

  assert.equal(response.status, 200)
  assert.equal(response.body.certificate.certificateId, originalId)
  assert.equal(response.body.certificate.status, 'REVOKED')
  assert.equal(typeof response.body.certificate.revokedAt, 'string')

  const stored = await prisma.certificate.findUnique({
    where: { certificateId: originalId },
  })
  assert.notEqual(stored.revokedAt, null)
  assert.equal(stored.certificateId, originalId)
  assert.equal(stored.sha256Hash, originalHash)

  const log = await prisma.revocationLog.findFirst({
    where: { certificateRecordId: stored.id },
  })
  assert.equal(log.organizationId, stored.organizationId)
  assert.equal(log.reason, 'Course eligibility changed')
  assert.notEqual(log.revokedAt, null)

  const publicResponse = await request(app).get(`/api/verify/${originalId}`)
  assert.equal(publicResponse.status, 200)
  assert.equal(publicResponse.body.status, 'REVOKED')
})

test('revocation requires a reason', async () => {
  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: 'Missing Reason Recipient',
      recipientEmail: 'missing-reason@example.com',
      courseName: 'Missing Reason Test',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  const response = await request(app)
    .patch(`/api/certificates/${created.body.certificate.certificateId}/revoke`)
    .set('Authorization', `Bearer ${firstToken}`)
    .send({ reason: '   ' })

  assert.equal(response.status, 400)
})

test('revocation requires authentication', async () => {
  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: 'Unauthorized Revoke Recipient',
      recipientEmail: 'unauthorized-revoke@example.com',
      courseName: 'Unauthorized Revoke Test',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  const response = await request(app)
    .patch(`/api/certificates/${created.body.certificate.certificateId}/revoke`)
    .send({ reason: 'Unauthorized attempt' })

  assert.equal(response.status, 401)
})

test('organizations cannot revoke another organizations certificate', async () => {
  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${secondToken}`)
    .send({
      recipientName: 'Owned Certificate',
      recipientEmail: 'owned@example.com',
      courseName: 'Ownership Test',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  const response = await request(app)
    .patch(`/api/certificates/${created.body.certificate.certificateId}/revoke`)
    .set('Authorization', `Bearer ${firstToken}`)
    .send({ reason: 'Cross-organization attempt' })

  assert.equal(response.status, 404)
})

test('revocation rejects unknown certificates', async () => {
  const response = await request(app)
    .patch(`/api/certificates/unknown-certificate/revoke`)
    .set('Authorization', `Bearer ${firstToken}`)
    .send({ reason: 'Unknown certificate' })

  assert.equal(response.status, 404)
})

test('duplicate revocation is rejected', async () => {
  const created = await request(app)
    .post('/api/certificates')
    .set('Authorization', `Bearer ${firstToken}`)
    .send({
      recipientName: 'Duplicate Revoke Recipient',
      recipientEmail: 'duplicate-revoke@example.com',
      courseName: 'Duplicate Revoke Test',
      issuedAt: '2026-12-03',
    })
  assert.equal(created.status, 201)

  const identifier = created.body.certificate.certificateId
  const first = await request(app)
    .patch(`/api/certificates/${identifier}/revoke`)
    .set('Authorization', `Bearer ${firstToken}`)
    .send({ reason: 'Initial revocation' })
  assert.equal(first.status, 200)

  const second = await request(app)
    .patch(`/api/certificates/${identifier}/revoke`)
    .set('Authorization', `Bearer ${firstToken}`)
    .send({ reason: 'Duplicate revocation' })
  assert.equal(second.status, 409)

  const logCount = await prisma.revocationLog.count({
    where: {
      certificate: {
        certificateId: identifier,
      },
    },
  })
  assert.equal(logCount, 1)
})

test('verification history requires authentication', async () => {
  const response = await request(app).get('/api/verify/history')
  assert.equal(response.status, 401)
})

test('verification history is isolated to the authenticated organization', async () => {
  const firstHistory = await request(app)
    .get('/api/verify/history?page=1&pageSize=20')
    .set('Authorization', `Bearer ${firstToken}`)
  assert.equal(firstHistory.status, 200)

  const secondHistory = await request(app)
    .get('/api/verify/history?page=1&pageSize=20')
    .set('Authorization', `Bearer ${secondToken}`)
  assert.equal(secondHistory.status, 200)

  const firstIds = new Set(firstHistory.body.records.map((record) => record.certificateId))
  for (const record of secondHistory.body.records) {
    assert.equal(firstIds.has(record.certificateId), false)
  }
})
