import { renderSVG } from '#qrcode/core'
import { parseDesign } from '#shared/design'

export function renderImage(input: unknown): string {
  if (!input || typeof input !== 'object' || !('value' in input)) {
    throw createError({ statusCode: 400, statusMessage: 'Provide a value to encode.' })
  }

  const { value, ...query } = input
  if (typeof value !== 'string' || !value || value.length > 7089) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Provide one nonempty string that fits a QR code.',
    })
  }

  try {
    return renderSVG(value, parseDesign(query))
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    throw createError({
      statusCode: 400,
      statusMessage: 'Check the QR settings and content length.',
    })
  }
}
