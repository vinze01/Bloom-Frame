export default defineEventHandler(async (event) => {
  const { stripe, origin, price, secret } = stripeProvider(event)
  if (getHeader(event, 'origin') !== origin)
    throw createError({
      statusCode: 403,
      statusMessage: 'Checkout must start from Bloomframe.',
    })
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price, quantity: 1 }],
    metadata: { product: 'bloomframe-ad-free' },
    success_url: origin + '/pricing?checkout={CHECKOUT_SESSION_ID}',
    cancel_url: origin + '/pricing',
  })
  if (!session.url)
    throw createError({
      statusCode: 502,
      statusMessage: 'Checkout could not be started.',
    })
  setCookie(event, checkoutCookie, signed(secret, 'checkout', session.id), {
    httpOnly: true,
    secure: origin.startsWith('https:'),
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })
  return { url: session.url }
})
