import { writeBarcode } from '#qrcode/writer'

export async function renderBarcode(input: unknown): Promise<string> {
  if (!input || typeof input !== 'object' || !('value' in input)) {
    throw createError({ statusCode: 400, statusMessage: 'Provide a barcode value.' })
  }

  const { value, ...query } = input
  if (typeof value !== 'string' || !value || value.length > 200) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Provide one barcode value of up to 200 characters.',
    })
  }

  try {
    return await writeBarcode(value, parseBarcodeDesign(query))
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    throw createError({
      statusCode: 400,
      statusMessage: 'Check the barcode format, value and label settings.',
    })
  }
}
