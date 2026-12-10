export default defineEventHandler(async (event) => {
  const slug = getSlug(event)
  const token = getHeader(event, 'authorization')?.match(
    /^Bearer ([A-Za-z0-9_-]{43})$/,
  )?.[1]
  if (!token)
    throw createError({
      statusCode: 401,
      statusMessage: 'A private management code is required.',
    })
  await removeKeepsake(event, slug, token)
  return { deleted: true }
})
