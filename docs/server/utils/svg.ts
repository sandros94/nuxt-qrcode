type RenderImage = (input: unknown) => string | Promise<string>

export function definePublicImage(render: RenderImage) {
  return defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'no-store')
    if (event.path.length > MAX_IMAGE_URL) {
      throw createError({ statusCode: 414, statusMessage: 'Shorten the public image URL.' })
    }

    const svg = await render(getQuery(event))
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
}

export function defineImagePreview(render: RenderImage) {
  return defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'no-store')
    const length = Number(getHeader(event, 'content-length'))
    if (!Number.isSafeInteger(length) || length < 1 || length > 32768) {
      throw createError({ statusCode: 413, statusMessage: 'Send a JSON body of up to 32 KiB.' })
    }

    const svg = await render(await readBody<unknown>(event))
    setHeader(event, 'Content-Type', 'image/svg+xml; charset=utf-8')
    return svg
  })
}
