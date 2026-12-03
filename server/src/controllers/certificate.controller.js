import QRCode from 'qrcode'
import { prisma } from '../lib/prisma.js'
import { generateCertificateHash, generateCertificateId } from '../lib/certificate.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function cleanText(value, label, maxLength, required = true) {
  if (typeof value !== 'string') {
    return required ? { error: `${label} is required` } : { value: undefined }
  }
  const cleaned = value.trim().replace(/[\u0000-\u001F\u007F]/g, '')
  if (required && !cleaned) {
    return { error: `${label} is required` }
  }
  if (cleaned.length > maxLength) {
    return { error: `${label} must be ${maxLength} characters or fewer` }
  }
  return { value: cleaned || undefined }
}

function publicCertificate(certificate) {
  return {
    id: certificate.id,
    certificateId: certificate.certificateId,
    organizationId: certificate.organizationId,
    recipientName: certificate.recipientName,
    recipientEmail: certificate.recipientEmail,
    courseName: certificate.courseName,
    issuerName: certificate.issuerName,
    issuedAt: certificate.issuedAt,
    description: certificate.description,
    sha256Hash: certificate.sha256Hash,
    qrCodeDataUrl: certificate.qrCodeDataUrl,
    revokedAt: certificate.revokedAt,
    createdAt: certificate.createdAt,
  }
}

export async function createCertificate(request, response, next) {
  try {
    const recipientName = cleanText(request.body?.recipientName, 'Recipient name', 100)
    if (recipientName.error) {
      return response.status(400).json({ error: recipientName.error })
    }
    const courseName = cleanText(request.body?.courseName, 'Course/program name', 200)
    if (courseName.error) {
      return response.status(400).json({ error: courseName.error })
    }
    if (typeof request.body?.recipientEmail !== 'string') {
      return response.status(400).json({ error: 'Recipient email is required' })
    }
    const recipientEmail = request.body.recipientEmail.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(recipientEmail) || recipientEmail.length > 255) {
      return response.status(400).json({ error: 'A valid recipient email is required' })
    }

    if (typeof request.body?.issuedAt !== 'string') {
      return response.status(400).json({ error: 'Issue date is required' })
    }
    const issuedAt = new Date(request.body.issuedAt)
    if (Number.isNaN(issuedAt.getTime())) {
      return response.status(400).json({ error: 'A valid issue date is required' })
    }

    const description = cleanText(request.body?.description, 'Description', 1000, false)
    if (description.error) {
      return response.status(400).json({ error: description.error })
    }

    const organization = await prisma.organization.findUnique({
      where: { id: request.organization.id },
      select: { id: true, name: true },
    })
    if (!organization) {
      return response.status(404).json({ error: 'Organization not found' })
    }

    const hashData = {
      organizationId: organization.id,
      recipientName: recipientName.value,
      recipientEmail,
      courseName: courseName.value,
      issuerName: organization.name,
      issuedAt: issuedAt.toISOString(),
      description: description.value || null,
    }
    const sha256Hash = generateCertificateHash(hashData)

    let certificate
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const certificateId = generateCertificateId()
      const hash = generateCertificateHash(hashData)
      try {
        certificate = await prisma.certificate.create({
          data: {
            certificateId,
            organizationId: organization.id,
            recipientName: recipientName.value,
            recipientEmail,
            courseName: courseName.value,
            issuerName: organization.name,
            issuedAt,
            description: description.value,
            sha256Hash: hash,
          },
        })
        break
      } catch (error) {
        if (error?.code === 'P2002') {
          const idCollision = await prisma.certificate.findUnique({
            where: { certificateId },
            select: { id: true },
          })
          if (idCollision && attempt < 4) {
            continue
          }
          if (!idCollision) {
            return response.status(409).json({
              error: 'An identical certificate already exists for this organization',
            })
          }
        }
        throw error
      }
    }
    if (!certificate) {
      return response.status(500).json({ error: 'Could not generate a unique certificate ID' })
    }

    const frontendBaseUrl = (process.env.FRONTEND_BASE_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/+$/, '')
    const verificationUrl = `${frontendBaseUrl}/verify/${encodeURIComponent(certificate.certificateId)}`
    const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl)

    return response.status(201).json({
      certificate: {
        ...publicCertificate(certificate),
        qrCodeDataUrl,
        verificationUrl,
      },
    })
  } catch (error) {
    return next(error)
  }
}

export async function listCertificates(request, response, next) {
  try {
    const certificates = await prisma.certificate.findMany({
      where: { organizationId: request.organization.id },
      orderBy: { createdAt: 'desc' },
    })
    return response.status(200).json({
      certificates: certificates.map((certificate) => publicCertificate(certificate)),
    })
  } catch (error) {
    return next(error)
  }
}

export async function getCertificate(request, response, next) {
  try {
    const identifier = request.params.id
    if (typeof identifier !== 'string' || !identifier.trim()) {
      return response.status(400).json({ error: 'Certificate identifier is required' })
    }

    const certificate = await prisma.certificate.findFirst({
      where: {
        organizationId: request.organization.id,
        ...(UUID_PATTERN.test(identifier)
          ? { id: identifier }
          : { certificateId: identifier }),
      },
    })
    if (!certificate) {
      return response.status(404).json({ error: 'Certificate not found' })
    }

    const frontendBaseUrl = (process.env.FRONTEND_BASE_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/+$/, '')
    const verificationUrl = `${frontendBaseUrl}/verify/${encodeURIComponent(certificate.certificateId)}`
    const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl)
    return response.status(200).json({
      certificate: {
        ...publicCertificate(certificate),
        qrCodeDataUrl,
        verificationUrl,
      },
    })
  } catch (error) {
    return next(error)
  }
}

export async function revokeCertificate(request, response, next) {
  const reasonResult = cleanText(request.body?.reason, 'Revocation reason', 1000)
  if (reasonResult.error) {
    return response.status(400).json({ error: reasonResult.error })
  }

  const identifier = typeof request.params.id === 'string'
    ? request.params.id.trim()
    : ''
  if (!identifier) {
    return response.status(400).json({ error: 'Certificate identifier is required' })
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const certificate = await transaction.certificate.findFirst({
        where: {
          organizationId: request.organization.id,
          ...(UUID_PATTERN.test(identifier)
            ? { id: identifier }
            : { certificateId: identifier }),
        },
        select: {
          id: true,
          certificateId: true,
          organizationId: true,
          revokedAt: true,
        },
      })

      if (!certificate) {
        return { kind: 'not-found' }
      }
      if (certificate.revokedAt) {
        return { kind: 'duplicate', certificate }
      }

      const revokedAt = new Date()
      const updated = await transaction.certificate.updateMany({
        where: {
          id: certificate.id,
          organizationId: request.organization.id,
          revokedAt: null,
        },
        data: { revokedAt },
      })
      if (updated.count !== 1) {
        return { kind: 'duplicate', certificate }
      }

      await transaction.revocationLog.create({
        data: {
          certificateRecordId: certificate.id,
          organizationId: certificate.organizationId,
          reason: reasonResult.value,
          revokedAt,
        },
      })

      return { kind: 'revoked', certificate, revokedAt }
    })

    if (result.kind === 'not-found') {
      return response.status(404).json({ error: 'Certificate not found' })
    }
    if (result.kind === 'duplicate') {
      return response.status(409).json({ error: 'Certificate has already been revoked' })
    }

    return response.status(200).json({
      certificate: {
        certificateId: result.certificate.certificateId,
        status: 'REVOKED',
        revokedAt: result.revokedAt,
        revocationReason: reasonResult.value,
      },
    })
  } catch (error) {
    return next(error)
  }
}
