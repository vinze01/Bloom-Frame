import { z } from 'zod'
const maxBody = 5_600_000
const schema = z.object({
  recipient: z.string().trim().max(64),
  message: z.string().trim().max(2000),
  reveal: z.boolean(),
  image: z
    .string()
    .max(5_590_000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/),
})
function validJpeg(bytes: Buffer) {
  if (
    bytes.length > 4 * 1024 * 1024 ||
    bytes[0] !== 255 ||
    bytes[1] !== 216 ||
    bytes.at(-2) !== 255 ||
    bytes.at(-1) !== 217
  )
    return false

  let offset = 2
  while (offset + 4 < bytes.length && bytes[offset++] === 255) {
    while (bytes[offset] === 255) offset++
    const marker = bytes[offset++]
    if (offset + 2 > bytes.length || marker === 0xda || marker === 0xd9)
      return false
    const length = bytes.readUInt16BE(offset)
    if (length < 2 || offset + length > bytes.length) return false
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (length < 8) return false
      const height = bytes.readUInt16BE(offset + 3)
      const width = bytes.readUInt16BE(offset + 5)
      return width > 0 && height > 0 && width <= 4096 && height <= 4096
    }
    offset += length
  }
  return false
}

export default defineEventHandler(async (event) => {
  if (!deployment(event).publishing)
    throw createError({
      statusCode: 503,
      statusMessage: 'Publishing storage is unavailable.',
    })
  const length = Number(getHeader(event, 'content-length'))
  if (
    !length ||
    length > maxBody ||
    !getHeader(event, 'content-type')?.startsWith('application/json')
  ) {
    throw createError({
      statusCode: 413,
      statusMessage: 'Choose a smaller keepsake image (up to 4 MB).',
    })
  }
  const result = await readValidatedBody(event, (input) =>
    schema.safeParse(input),
  )
  if (!result.success)
    throw createError({
      statusCode: 400,
      statusMessage:
        'This keepsake is missing information or contains an invalid image.',
    })
  const { image, ...gift } = result.data
  const bytes = Buffer.from(image.slice(23), 'base64')
  if (!validJpeg(bytes)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Publish a JPEG image under 4 MB.',
    })
  }
  try {
    return await saveKeepsake(event, gift, bytes)
  } catch (error) {
    if ((error as { statusCode?: number }).statusCode === 503) throw error
    console.error('Keepsake storage operation failed', (error as Error).name)
    throw createError({
      statusCode: 503,
      statusMessage:
        'The gift could not be saved. Check the publishing storage or try again.',
    })
  }
})
