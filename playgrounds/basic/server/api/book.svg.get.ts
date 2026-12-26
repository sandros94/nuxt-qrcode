import { defineEventHandler } from 'nuxt/server'

import { writeBarcode } from '#qrcode/writer'

export default defineEventHandler(async () => {
  const svg = await writeBarcode('9780306406157', { format: 'isbn' })
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } })
})
