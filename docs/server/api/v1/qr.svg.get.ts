import { MAX_IMAGE_URL } from '#shared/design'

export default defineEventHandler((event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  if (event.path.length > MAX_IMAGE_URL) {
    throw createError({ statusCode: 414, statusMessage: 'Shorten the public image URL.' })
  }

  const svg = renderImage(getQuery(event))
  setHeaders(event, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=31536000',
    'Netlify-Vary': 'query',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'X-Robots-Tag': 'noindex',
  })
  return svg
})
