export default defineEventHandler(async (event) => {
  const stream = await getKeepsakePhoto(event, getSlug(event))
  setHeader(event, 'Content-Type', 'image/jpeg')
  setHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  setHeader(event, 'Cross-Origin-Resource-Policy', 'same-origin')
  return sendStream(event, stream)
})
