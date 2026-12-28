import { toDataURL } from '#qrcode/core'
import { useQRcode } from '#qrcode/server/utils/use-qrcode'

export default defineEventHandler(async (event) => {
  const { data } = await readBody<{ data?: string }>(event)

  if (!data || typeof data !== 'string' || !data.trim())
    throw createError({
      statusCode: 400,
      message: !data ? 'Missing data to encode' : 'Data must be a string',
    })

  setHeader(event, 'Cache-Control', 'no-store')
  return toDataURL(useQRcode(data, { variant: 'pixelated' }))
})
