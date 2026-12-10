export default defineEventHandler(async (event) => {
  const { origin, secret } = stripeProvider(event)
  const id = checkSigned(secret, 'access', getCookie(event, accessCookie))
  const order = await paidOrder(event, id)
  if (!order)
    throw createError({
      statusCode: 403,
      statusMessage: 'Ad-Free access could not be verified.',
    })
  saveAccess(event, id, origin, secret)
  return { code: signed(secret, 'restore', id) }
})
