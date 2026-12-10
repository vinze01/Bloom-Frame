import { createHmac, timingSafeEqual } from 'node:crypto'
import Stripe from 'stripe'
import type { H3Event } from 'h3'

export const accessCookie = 'bf_ad_free'
export const checkoutCookie = 'bf_checkout'
const signature = (secret: string, purpose: string, id: string) =>
  createHmac('sha256', secret)
    .update(purpose + ':' + id)
    .digest('base64url')
export const signed = (secret: string, purpose: string, id: string) =>
  id + '.' + signature(secret, purpose, id)
export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}
export function checkSigned(secret: string, purpose: string, value?: string) {
  const [id, mac, extra] = (value ?? '').split('.')
  if (
    !id ||
    !mac ||
    extra !== undefined ||
    !/^[\w-]{20,160}$/.test(id) ||
    !/^[\w-]{43}$/.test(mac)
  )
    return ''
  return safeEqual(mac, signature(secret, purpose, id)) ? id : ''
}
export function stripeProvider(event: H3Event) {
  const { config, checkout, origin } = deployment(event)
  if (!checkout)
    throw createError({
      statusCode: 503,
      statusMessage: 'Ad-Free checkout is unavailable.',
    })
  const stripe = new Stripe(config.stripeKey)
  return {
    stripe,
    origin,
    price: config.stripePrice,
    secret: config.sessionSecret,
  }
}
export function saveAccess(
  event: H3Event,
  id: string,
  origin: string,
  secret: string,
) {
  setCookie(event, accessCookie, signed(secret, 'access', id), {
    httpOnly: true,
    secure: origin.startsWith('https:'),
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  })
}
export async function paidOrder(event: H3Event, id: string) {
  const { stripe, price } = stripeProvider(event)
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,120}$/.test(id)) return null
  try {
    const order = await stripe.checkout.sessions.retrieve(id, {
      expand: ['line_items', 'payment_intent.latest_charge'],
    })
    const intent = order.payment_intent as Stripe.PaymentIntent | null
    const charge = intent?.latest_charge as Stripe.Charge | null
    return order.mode === 'payment' &&
      order.payment_status === 'paid' &&
      order.metadata?.product === 'bloomframe-ad-free' &&
      order.line_items?.data.length === 1 &&
      order.line_items.data[0]?.price?.id === price &&
      charge &&
      !charge.refunded &&
      !charge.disputed
      ? order
      : null
  } catch (error) {
    if ((error as { code?: string }).code === 'resource_missing') return null
    throw error
  }
}
export async function hasEntitlement(event: H3Event) {
  const { config, checkout } = deployment(event)
  if (!checkout) return false
  const id = checkSigned(
    config.sessionSecret,
    'access',
    getCookie(event, accessCookie),
  )
  return id ? Boolean(await paidOrder(event, id)) : false
}
