import { prisma } from '../lib/prisma.js'
import { generateCertificateHash, safeHashEquals } from '../lib/certificate.js'

function getCertificateHashData(certificate) {
  return {
    organizationId: certificate.organizationId,
    recipientName: certificate.recipientName,
    recipientEmail: certificate.recipientEmail,
    courseName: certificate.courseName,
    issuerName: certificate.issuerName,
    issuedAt: certificate.issuedAt.toISOString(),
    description: certificate.description || null,
  }
}

function publicVerification(certificate, result, verifiedAt) {
  return {
    certificateId: certificate.certificateId,
    recipientName: certificate.recipientName,
    courseName: certificate.courseName,
    issuingOrganization: certificate.organization.name,
    issueDate: certificate.issuedAt,
    status: result,
    verifiedAt,
  }
}

export async function verifyCertificate(request, response, next) {
  const searchedCertificateId = typeof request.params.certificateId === 'string'
    ? request.params.certificateId.trim()
    : ''

  if (!searchedCertificateId || searchedCertificateId.length > 128) {
    return response.status(400).json({ error: 'A valid certificate ID is required' })
  }

  try {
    const certificate = await prisma.certificate.findUnique({
      where: { certificateId: searchedCertificateId },
      include: {
        organization: {
          select: { name: true },
        },
      },
    })

    if (!certificate) {
      await prisma.verificationLog.create({
        data: {
          searchedCertificateId,
          certificateRecordId: null,
          result: 'INVALID',
        },
      })
      return response.status(404).json({
        status: 'INVALID',
        certificateId: searchedCertificateId,
        verifiedAt: new Date(),
        error: 'Certificate not found',
      })
    }

    const calculatedHash = generateCertificateHash(getCertificateHashData(certificate))
    const integrityValid = safeHashEquals(calculatedHash, certificate.sha256Hash)
    let result = 'VALID'
    if (!integrityValid) {
      result = 'INVALID'
    } else if (certificate.revokedAt) {
      result = 'REVOKED'
    }

    const verifiedAt = new Date()
    await prisma.verificationLog.create({
      data: {
        searchedCertificateId,
        certificateRecordId: certificate.id,
        result,
        verifiedAt,
      },
    })

    const statusCode = result === 'VALID' ? 200 : result === 'REVOKED' ? 200 : 422
    const publicResult = publicVerification(certificate, result, verifiedAt)
    return response.status(statusCode).json({
      ...publicResult,
      ...(result === 'INVALID' ? { integrityFailure: !integrityValid } : {}),
    })
  } catch (error) {
    return next(error)
  }
}

export async function getVerificationHistory(request, response, next) {
  const page = Number.parseInt(request.query.page || '1', 10)
  const pageSize = Number.parseInt(request.query.pageSize || '20', 10)

  if (!Number.isInteger(page) || page < 1) {
    return response.status(400).json({ error: 'A valid page number is required' })
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    return response.status(400).json({ error: 'Page size must be between 1 and 100' })
  }

  try {
    const organizationId = request.organization.id
    const where = {
      certificate: {
        is: { organizationId },
      },
    }
    const [records, total] = await Promise.all([
      prisma.verificationLog.findMany({
        where,
        orderBy: { verifiedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          searchedCertificateId: true,
          result: true,
          verifiedAt: true,
          certificate: {
            select: {
              certificateId: true,
              recipientName: true,
              courseName: true,
              organizationId: true,
            },
          },
        },
      }),
      prisma.verificationLog.count({ where }),
    ])

    return response.status(200).json({
      records: records.map((record) => ({
        certificateId: record.certificate?.certificateId || record.searchedCertificateId,
        recipientName: record.certificate?.recipientName,
        courseName: record.certificate?.courseName,
        result: record.result,
        verifiedAt: record.verifiedAt,
      })),
      pagination: {
        page,
        pageSize,
        total,
        pageCount: Math.max(1, Math.ceil(total / pageSize)),
      },
    })
  } catch (error) {
    return next(error)
  }
}
