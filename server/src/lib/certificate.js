import crypto from 'node:crypto'

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize)
  }
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = canonicalize(value[key])
        return result
      }, {})
  }
  return value
}

export function generateCertificateId() {
  return crypto.randomBytes(16).toString('hex')
}

export function generateCertificateHash(data) {
  const canonical = JSON.stringify(canonicalize(data))
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex')
}

export function safeHashEquals(left, right) {
  if (
    typeof left !== 'string'
    || typeof right !== 'string'
    || left.length !== right.length
  ) {
    return false
  }
  const leftBuffer = Buffer.from(left, 'utf8')
  const rightBuffer = Buffer.from(right, 'utf8')
  if (leftBuffer.length !== rightBuffer.length) {
    return false
  }
  return crypto.timingSafeEqual(leftBuffer, rightBuffer)
}
