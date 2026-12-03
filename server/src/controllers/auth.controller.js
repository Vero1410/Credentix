import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { prisma } from '../lib/prisma.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/

function validateText(value, label, maxLength) {
  if (typeof value !== 'string') {
    return `${label} is required`
  }
  const cleaned = value.trim()
  if (!cleaned) {
    return `${label} is required`
  }
  if (cleaned.length > maxLength) {
    return `${label} must be ${maxLength} characters or fewer`
  }
  return null
}

function createSlug(name) {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
  return base || 'organization'
}

async function createUniqueSlug(name) {
  const base = createSlug(name)
  const existing = await prisma.organization.findUnique({
    where: { slug: base },
    select: { id: true },
  })
  if (!existing) {
    return base
  }
  return `${base}-${Date.now().toString(36).slice(-6)}`
}

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set')
  }
  return process.env.JWT_SECRET
}

function createAccessToken(organization) {
  return jwt.sign(
    { jti: randomUUID(), organizationId: organization.id, email: organization.email },
    getJwtSecret(),
    { expiresIn: '1h', issuer: 'credentix', algorithm: 'HS256' },
  )
}

function publicOrganization(organization) {
  return {
    id: organization.id,
    name: organization.name,
    slug: organization.slug,
    adminName: organization.adminName,
    email: organization.email,
    createdAt: organization.createdAt,
  }
}

export async function register(request, response, next) {
  try {
    const nameError = validateText(request.body?.organizationName, 'Organization name', 120)
    const adminError = validateText(request.body?.adminName, 'Admin name', 100)
    if (nameError || adminError) {
      return response.status(400).json({ error: nameError || adminError })
    }

    const organizationName = request.body.organizationName.trim()
    const adminName = request.body.adminName.trim()
    if (typeof request.body.email !== 'string') {
      return response.status(400).json({ error: 'Email is required' })
    }
    const email = request.body.email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(email) || email.length > 255) {
      return response.status(400).json({ error: 'A valid email is required' })
    }

    if (typeof request.body.password !== 'string') {
      return response.status(400).json({ error: 'Password is required' })
    }
    if (!PASSWORD_PATTERN.test(request.body.password)) {
      return response.status(400).json({
        error: 'Password must be 8-128 characters and include uppercase, lowercase, and a number',
      })
    }

    const existing = await prisma.organization.findUnique({
      where: { email },
      select: { id: true },
    })
    if (existing) {
      return response.status(409).json({ error: 'An organization with this email already exists' })
    }

    const passwordHash = await bcrypt.hash(request.body.password, 12)
    const slug = await createUniqueSlug(organizationName)
    const organization = await prisma.organization.create({
      data: {
        name: organizationName,
        slug,
        adminName,
        email,
        passwordHash,
      },
    })

    const accessToken = createAccessToken(organization)
    return response.status(201).json({
      organization: publicOrganization(organization),
      accessToken,
    })
  } catch (error) {
    if (error?.code === 'P2002') {
      return response.status(409).json({ error: 'An organization with this email already exists' })
    }
    return next(error)
  }
}

export async function login(request, response, next) {
  try {
    if (typeof request.body?.email !== 'string') {
      return response.status(400).json({ error: 'Email is required' })
    }
    if (typeof request.body?.password !== 'string' || !request.body.password) {
      return response.status(400).json({ error: 'Password is required' })
    }

    const email = request.body.email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(email) || email.length > 255) {
      return response.status(400).json({ error: 'A valid email is required' })
    }

    const organization = await prisma.organization.findUnique({
      where: { email },
    })
    if (!organization) {
      return response.status(401).json({ error: 'Invalid email or password' })
    }

    const passwordMatches = await bcrypt.compare(request.body.password, organization.passwordHash)
    if (!passwordMatches) {
      return response.status(401).json({ error: 'Invalid email or password' })
    }

    const accessToken = createAccessToken(organization)
    return response.status(200).json({
      organization: publicOrganization(organization),
      accessToken,
    })
  } catch (error) {
    return next(error)
  }
}

export async function me(request, response, next) {
  try {
    const organization = await prisma.organization.findUnique({
      where: { id: request.organization.id },
    })
    if (!organization) {
      return response.status(404).json({ error: 'Organization not found' })
    }
    return response.status(200).json({ organization: publicOrganization(organization) })
  } catch (error) {
    return next(error)
  }
}

export async function logout(request, response, next) {
  try {
    const payload = request.accessTokenPayload
    if (!payload?.jti || !payload?.exp) {
      return response.status(400).json({ error: 'Invalid access token' })
    }
    await prisma.revokedToken.upsert({
      where: { jti: payload.jti },
      update: {},
      create: {
        jti: payload.jti,
        expiresAt: new Date(payload.exp * 1000),
      },
    })
    return response.status(200).json({ success: true })
  } catch (error) {
    return next(error)
  }
}
