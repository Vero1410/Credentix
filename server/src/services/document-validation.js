import { readFile } from 'node:fs/promises'
import { inflateSync } from 'node:zlib'
import { fileTypeFromFile } from 'file-type'
import jpeg from 'jpeg-js'

const ALLOWED_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg'])
const MAX_IMAGE_PIXELS = 20_000_000
const MAX_PNG_DECODE_BYTES = 100 * 1024 * 1024
const CRC32_TABLE = Uint32Array.from({ length: 256 }, (_value, index) => {
  let crc = index
  for (let bit = 0; bit < 8; bit += 1) {
    crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  return crc >>> 0
})

function validPdf(contents) {
  const header = contents.subarray(0, 1024).toString('latin1')
  const footer = contents.subarray(-2048).toString('latin1').trimEnd()
  const startXref = /startxref\s+(\d+)\s+%%EOF$/.exec(footer)
  if (!/%PDF-\d\.\d/.test(header) || !startXref) return false

  const xrefOffset = Number(startXref[1])
  if (!Number.isSafeInteger(xrefOffset) || xrefOffset >= contents.length) return false
  const xrefContents = contents.subarray(xrefOffset).toString('latin1')
  if (/^xref(?:[\s\r\n])/.test(xrefContents)) {
    return /\btrailer\s*<<[\s\S]*?\/Root\s+\d+\s+\d+\s+R/.test(xrefContents)
  }
  return /^\d+\s+\d+\s+obj\b/.test(xrefContents)
    && /\/Type\s*\/XRef\b/.test(xrefContents)
    && /\/Root\s+\d+\s+\d+\s+R/.test(xrefContents)
    && /\bstream(?:\r?\n)/.test(xrefContents)
    && /endstream[\s\S]*\bendobj\b/.test(xrefContents)
}

function crc32(contents) {
  let crc = 0xffffffff
  for (const byte of contents) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff]
  }
  return (crc ^ 0xffffffff) >>> 0
}

function validPng(contents) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  if (contents.length < 45 || !contents.subarray(0, 8).equals(signature)) return false

  let offset = 8
  let sawHeader = false
  let sawData = false
  let endedData = false
  let expectedDataLength = 0
  const dataChunks = []
  while (offset + 12 <= contents.length) {
    const length = contents.readUInt32BE(offset)
    const end = offset + 12 + length
    if (end > contents.length) return false

    const type = contents.subarray(offset + 4, offset + 8).toString('ascii')
    const data = contents.subarray(offset + 8, offset + 8 + length)
    const expectedCrc = contents.readUInt32BE(offset + 8 + length)
    if (crc32(contents.subarray(offset + 4, offset + 8 + length)) !== expectedCrc) return false

    if (!sawHeader) {
      if (type !== 'IHDR' || length !== 13) return false
      const width = data.readUInt32BE(0)
      const height = data.readUInt32BE(4)
      const bitDepth = data[8]
      const colorType = data[9]
      const interlace = data[12]
      const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType]
      const validDepths = {
        0: [1, 2, 4, 8, 16],
        2: [8, 16],
        3: [1, 2, 4, 8],
        4: [8, 16],
        6: [8, 16],
      }
      if (!width || !height || width * height > MAX_IMAGE_PIXELS
        || !channels || !validDepths[colorType].includes(bitDepth)
        || data[10] !== 0 || data[11] !== 0 || (interlace !== 0 && interlace !== 1)) {
        return false
      }
      const passes = interlace === 0
        ? [[0, 0, 1, 1]]
        : [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]]
      expectedDataLength = passes.reduce((total, [startX, startY, stepX, stepY]) => {
        const passWidth = width > startX ? Math.ceil((width - startX) / stepX) : 0
        const passHeight = height > startY ? Math.ceil((height - startY) / stepY) : 0
        return total + passHeight * (Math.ceil((passWidth * channels * bitDepth) / 8) + 1)
      }, 0)
      if (expectedDataLength > MAX_PNG_DECODE_BYTES) return false
      sawHeader = true
    } else if (type === 'IHDR') {
      return false
    }

    if (type === 'IDAT') {
      if (endedData) return false
      sawData = true
      dataChunks.push(data)
    } else if (sawData && type !== 'IEND') {
      endedData = true
    }
    if (type === 'IEND') {
      if (length !== 0 || !sawData || end !== contents.length) return false
      try {
        const decoded = inflateSync(Buffer.concat(dataChunks), {
          maxOutputLength: expectedDataLength,
        })
        return decoded.length === expectedDataLength
      } catch {
        return false
      }
    }
    offset = end
  }
  return false
}

function validJpeg(contents) {
  if (contents.length < 12 || contents[0] !== 0xff || contents[1] !== 0xd8
    || contents[contents.length - 2] !== 0xff || contents[contents.length - 1] !== 0xd9) {
    return false
  }

  let offset = 2
  let sawFrame = false
  while (offset < contents.length - 2) {
    if (contents[offset] !== 0xff) return false
    while (contents[offset] === 0xff) offset += 1
    const marker = contents[offset]
    offset += 1
    if (marker === 0xd9) return sawFrame
    if (marker === 0xda) {
      if (!sawFrame || offset + 2 > contents.length - 2
        || offset + contents.readUInt16BE(offset) > contents.length - 2) {
        return false
      }
      try {
        const image = jpeg.decode(contents, {
          tolerantDecoding: false,
          maxResolutionInMP: MAX_IMAGE_PIXELS / 1_000_000,
          maxMemoryUsageInMB: 100,
        })
        return image.width > 0 && image.height > 0 && image.data.length === image.width * image.height * 4
      } catch {
        return false
      }
    }

    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue
    if (offset + 2 > contents.length - 2) return false
    const segmentLength = contents.readUInt16BE(offset)
    if (segmentLength < 2 || offset + segmentLength > contents.length - 2) return false
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      if (segmentLength < 8) return false
      const height = contents.readUInt16BE(offset + 3)
      const width = contents.readUInt16BE(offset + 5)
      if (!width || !height || width * height > MAX_IMAGE_PIXELS) return false
      sawFrame = true
    }
    offset += segmentLength
  }
  return false
}

export async function identifyDocument(filePath) {
  const detected = await fileTypeFromFile(filePath)
  if (!detected || !ALLOWED_TYPES.has(detected.mime)) return null

  const contents = await readFile(filePath)
  const isValid = detected.mime === 'application/pdf'
    ? validPdf(contents)
    : detected.mime === 'image/png'
      ? validPng(contents)
      : validJpeg(contents)
  return isValid ? detected.mime : null
}
