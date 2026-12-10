import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import pg from 'pg'
import { deleteGiftFile, readGiftFile, writeGiftFile } from './file-keepsakes'
import type { H3Event } from 'h3'

let database: pg.Pool | undefined
let objects: S3Client | undefined

export function publishedStorage(event: H3Event) {
  const { config, publishing, backend, origin } = deployment(event)
  if (!publishing || backend !== 'cloud')
    throw createError({
      statusCode: 503,
      statusMessage: 'Publishing storage is unavailable.',
    })
  database ??= new pg.Pool({
    connectionString: config.databaseUrl,
    max: 8,
    connectionTimeoutMillis: 5000,
  })
  objects ??= new S3Client({
    region: config.s3Region,
    endpoint: config.s3Endpoint || undefined,
    forcePathStyle: Boolean(config.s3Endpoint),
    credentials: {
      accessKeyId: config.s3Key,
      secretAccessKey: config.s3Secret,
    },
  })
  return { database, objects, bucket: config.s3Bucket, origin }
}
export const objectKey = (slug: string) => 'keepsakes/' + slug + '.jpg'
export const newSlug = () => randomBytes(18).toString('base64url')
export const newManagementToken = () => randomBytes(32).toString('base64url')
export const tokenHash = (value: string) =>
  createHash('sha256').update(value).digest('hex')

export function getSlug(event: H3Event) {
  const slug = getRouterParam(event, 'slug')
  if (!slug || !/^[A-Za-z0-9_-]{24}$/.test(slug))
    throw createError({ statusCode: 404, statusMessage: 'Keepsake not found.' })
  return slug
}
export function matchesToken(hash: string, value: string) {
  return timingSafeEqual(
    Buffer.from(hash, 'hex'),
    Buffer.from(tokenHash(value), 'hex'),
  )
}
function publishingFailure(
  stage: 'object-upload' | 'database-insert',
  error: unknown,
) {
  const details = error as {
    name?: string
    code?: string
    cause?: { code?: string }
    $metadata?: { httpStatusCode?: number }
  } | null
  console.error('Keepsake publishing failed', {
    stage,
    type: details?.name,
    code: details?.code ?? details?.cause?.code,
    status: details?.$metadata?.httpStatusCode,
  })
  return createError({
    statusCode: 503,
    statusMessage:
      'The gift could not be saved. Check the publishing storage or try again.',
    data: { service: stage === 'object-upload' ? 'image-storage' : 'database' },
  })
}
export async function saveKeepsake(
  event: H3Event,
  gift: { recipient: string; message: string; reveal: boolean },
  photo: Buffer,
) {
  const settings = deployment(event)
  if (!settings.publishing)
    throw createError({
      statusCode: 503,
      statusMessage: 'Gift publishing is unavailable.',
    })
  const slug = newSlug()
  const token = newManagementToken()
  const expiresAt = new Date(Date.now() + 30 * 86400000)
  const result = {
    slug,
    token,
    url: settings.origin + '/keepsake/' + slug,
    expiresAt: expiresAt.toISOString(),
  }
  if (settings.backend === 'file') {
    await writeGiftFile(settings.directory, slug, {
      ...gift,
      expires_at: result.expiresAt,
      token_hash: tokenHash(token),
      image: photo.toString('base64'),
    })
    return result
  }
  const { database, objects, bucket } = publishedStorage(event)
  try {
    await objects.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey(slug),
        ContentType: 'image/jpeg',
        Body: photo,
      }),
    )
  } catch (error) {
    throw publishingFailure('object-upload', error)
  }
  try {
    await database.query(
      'INSERT INTO keepsakes (slug, token_hash, recipient, message, reveal, expires_at) VALUES ($1,$2,$3,$4,$5,$6)',
      [
        slug,
        tokenHash(token),
        gift.recipient,
        gift.message,
        gift.reveal,
        expiresAt,
      ],
    )
  } catch (error) {
    // Lifecycle expiration also covers interrupted requests and orphaned objects.
    await objects
      .send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey(slug) }))
      .catch(() => {})
    throw publishingFailure('database-insert', error)
  }
  return result
}
function unavailable() {
  return createError({
    statusCode: 404,
    statusMessage: 'This keepsake is unavailable.',
  })
}
async function activeFile(directory: string, slug: string) {
  const record = await readGiftFile(directory, slug)
  if (!record) throw unavailable()
  if (Date.parse(record.expires_at) <= Date.now()) {
    await deleteGiftFile(directory, slug).catch(() => {})
    throw unavailable()
  }
  return record
}
export async function getKeepsake(event: H3Event, slug: string) {
  const settings = deployment(event)
  if (settings.publishing && settings.backend === 'file')
    return activeFile(settings.directory, slug)
  const { database } = publishedStorage(event)
  const result = await database.query(
    'SELECT recipient, message, reveal, expires_at FROM keepsakes WHERE slug=$1 AND revoked_at IS NULL AND expires_at > now()',
    [slug],
  )
  if (!result.rows[0])
    throw createError({
      statusCode: 404,
      statusMessage: 'This keepsake is unavailable.',
    })
  return result.rows[0] as {
    recipient: string
    message: string
    reveal: boolean
    expires_at: Date
  }
}
export async function getKeepsakePhoto(event: H3Event, slug: string) {
  const settings = deployment(event)
  if (settings.publishing && settings.backend === 'file') {
    const { image } = await activeFile(settings.directory, slug)
    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(Buffer.from(image, 'base64'))
        controller.close()
      },
    })
  }
  const { objects, bucket } = publishedStorage(event)
  await getKeepsake(event, slug)
  try {
    const result = await objects.send(
      new GetObjectCommand({ Bucket: bucket, Key: objectKey(slug) }),
    )
    if (result.Body) return result.Body.transformToWebStream()
  } catch (error) {
    if ((error as { name?: string }).name !== 'NoSuchKey') throw error
  }
  throw unavailable()
}
export async function removeKeepsake(
  event: H3Event,
  slug: string,
  token: string,
) {
  const settings = deployment(event)
  if (settings.publishing && settings.backend === 'file') {
    const record = await readGiftFile(settings.directory, slug)
    if (!record || !matchesToken(record.token_hash, token)) throw unavailable()
    await deleteGiftFile(settings.directory, slug)
    return
  }
  const { database, objects, bucket } = publishedStorage(event)
  const result = await database.query(
    'SELECT token_hash FROM keepsakes WHERE slug=$1',
    [slug],
  )
  if (!result.rows[0] || !matchesToken(result.rows[0].token_hash, token))
    throw createError({
      statusCode: 404,
      statusMessage: 'Keepsake or management code not found.',
    })
  // Revoke access first. If object deletion fails, the same token can retry deletion.
  await database.query(
    "UPDATE keepsakes SET revoked_at=now(), recipient='', message='' WHERE slug=$1",
    [slug],
  )
  await objects.send(
    new DeleteObjectCommand({ Bucket: bucket, Key: objectKey(slug) }),
  )
  await database.query('DELETE FROM keepsakes WHERE slug=$1', [slug])
}
