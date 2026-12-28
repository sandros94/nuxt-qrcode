import { defineEventHandler } from 'nuxt/server'

import { toPNG } from '#qrcode/png'
import { useQRcode } from '#qrcode/server/utils/use-qrcode'

export default defineEventHandler(async () => {
  const png = await toPNG(useQRcode('Ticket 720'))
  return new Response(png, { headers: { 'Content-Type': 'image/png' } })
})
