import { z } from 'zod'
const schema = z.object({
  value: z.string().max(220),
  type: z.enum(['checkout', 'pending', 'restore']),
})
export default defineEventHandler(async (event) => {
  const { origin, secret } = stripeProvider(event)
  if (getHeader(event, 'origin') !== origin)
    throw createError({
      statusCode: 403,
      statusMessage: 'Restoration must start from Bloomframe.',
    })
  const result = await readValidatedBody(event, (input) =>
    schema.safeParse(input),
  )
  if (!result.success)
    throw createError({
      statusCode: 400,
      statusMessage: 'Enter a valid purchase code.',
    })
  const { value, type } = result.data
  const pending = checkSigned(
    secret,
    'checkout',
    getCookie(event, checkoutCookie),
  )
  const id =
    type === 'restore' ? checkSigned(secret, 'restore', value) : pending
  const session =
    id && (type !== 'checkout' || value === pending)
      ? await paidOrder(event, id)
      : null
  if (!session) {
    throw createError({
      statusCode: 403,
      statusMessage: 'This payment could not be verified.',
    })
  }
  saveAccess(event, session.id, origin, secret)
  if (type !== 'restore') deleteCookie(event, checkoutCookie, { path: '/' })
  return { code: signed(secret, 'restore', session.id) }
})
