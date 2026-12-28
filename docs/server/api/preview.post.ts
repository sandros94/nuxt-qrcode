export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const length = Number(getHeader(event, 'content-length'))
  if (!Number.isSafeInteger(length) || length < 1 || length > 32768) {
    throw createError({ statusCode: 413, statusMessage: 'Send a JSON body of up to 32 KiB.' })
  }

  const svg = renderImage(await readBody<unknown>(event))
  setHeader(event, 'Content-Type', 'image/svg+xml; charset=utf-8')
  return svg
})
