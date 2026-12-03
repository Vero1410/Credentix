import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma.js'

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set')
  }
  return process.env.JWT_SECRET
}

export async function authenticate(request, response, next) {
  const authorization = request.get('authorization')
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return response.status(401).json({ error: 'Authentication required' })
  }

  const token = authorization.slice('Bearer '.length).trim()
  if (!token) {
    return response.status(401).json({ error: 'Authentication required' })
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      issuer: 'credentix',
    })
    if (!payload.organizationId || !payload.jti) {
      return response.status(401).json({ error: 'Invalid access token' })
    }
    const revoked = await prisma.revokedToken.findUnique({
      where: { jti: payload.jti },
      select: { jti: true },
    })
    if (revoked) {
      return response.status(401).json({ error: 'Access token has been revoked' })
    }
    request.organization = {
      id: payload.organizationId,
      email: payload.email,
    }
    request.accessTokenPayload = payload
    return next()
  } catch (_error) {
    return response.status(401).json({ error: 'Invalid or expired access token' })
  }
}
