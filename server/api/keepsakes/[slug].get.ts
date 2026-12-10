export default defineEventHandler(async (event) => {
  const slug = getSlug(event)
  const gift = await getKeepsake(event, slug)
  return {
    recipient: gift.recipient,
    message: gift.message,
    reveal: gift.reveal,
    image: '/api/keepsakes/' + slug + '/image',
  }
})
