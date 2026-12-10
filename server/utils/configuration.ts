import type { H3Event } from 'h3'
import { isAbsolute, relative, resolve, sep } from 'node:path'

function isPrivateDirectory(directory: string) {
  return !['public', '.output/public', '.nuxt', 'app', 'server'].some(
    (root) => {
      const path = relative(resolve(root), directory)
      return (
        path === '' ||
        (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep))
      )
    },
  )
}
export function deployment(event: H3Event) {
  const config = useRuntimeConfig(event)
  let origin = ''
  let localOrigin = false
  try {
    const request = getRequestURL(event)
    const url = new URL(
      config.siteOrigin || (import.meta.dev ? request.origin : ''),
    )
    localOrigin = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol === 'https:' || (url.protocol === 'http:' && localOrigin))
      origin = url.origin
    if (!config.siteOrigin && !localOrigin) origin = ''
  } catch {
    /* Sharing and checkout need a valid origin. */
  }
  const cloud = Boolean(
    config.databaseUrl &&
      config.s3Region &&
      config.s3Bucket &&
      config.s3Key &&
      config.s3Secret,
  )
  const cloudRequested = Boolean(
    config.databaseUrl ||
      config.s3Region ||
      config.s3Bucket ||
      config.s3Key ||
      config.s3Secret ||
      config.s3Endpoint,
  )
  const requestedDirectory = config.keepsakeDir
    ? resolve(config.keepsakeDir)
    : import.meta.dev && localOrigin && !cloudRequested
      ? resolve('.bloomframe-data')
      : ''
  const directory =
    requestedDirectory && isPrivateDirectory(requestedDirectory)
      ? requestedDirectory
      : ''
  return {
    config,
    origin,
    directory,
    localOrigin,
    publishing: Boolean(origin && (cloud || directory)),
    backend: cloud ? 'cloud' : directory ? 'file' : null,
    checkout: Boolean(
      config.siteOrigin &&
        origin &&
        config.stripeKey &&
        config.stripePrice &&
        config.sessionSecret.length >= 32,
    ),
  }
}
