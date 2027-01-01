import type { WritableBarcodeFormat, WriteBarcodeOptions } from 'nuxt-qrcode/writer'
import * as v from 'valibot'

export const barcodeSamples = {
  code_128: {
    label: 'Code 128',
    value: 'Ticket 720',
    hint: 'Use printable ASCII text, such as a receipt number.',
  },
  ean_13: {
    label: 'EAN-13',
    value: '4006381333931',
    hint: 'Use all 13 digits, including the check digit.',
  },
  ean_8: {
    label: 'EAN-8',
    value: '96385074',
    hint: 'Use all 8 digits, including the check digit.',
  },
  upc_a: {
    label: 'UPC-A',
    value: '036000291452',
    hint: 'Use all 12 digits. Keep any leading zeros.',
  },
  upc_e: { label: 'UPC-E', value: '04252614', hint: 'Use 8 digits starting with 0 or 1.' },
  isbn: {
    label: 'ISBN',
    value: '0306406152',
    hint: 'Use ISBN-10 or ISBN-13 without spaces or hyphens.',
  },
  ismn: {
    label: 'ISMN',
    value: 'M260000438',
    hint: 'Use M and 9 digits, or 13 digits starting with 9790.',
  },
} satisfies Record<WritableBarcodeFormat, { label: string; value: string; hint: string }>

const options = v.strictObject({
  format: v.custom<WritableBarcodeFormat>(
    (value) => typeof value === 'string' && Object.hasOwn(barcodeSamples, value),
  ),
  scale: v.optional(v.pipe(v.string(), v.regex(/^[1-8]$/), v.toNumber()), '3'),
  showText: v.optional(
    v.pipe(
      v.picklist(['true', 'false']),
      v.transform((value) => value === 'true'),
    ),
    'true',
  ),
})

export function parseBarcodeDesign(query: unknown) {
  const parsed = v.safeParse(options, query)
  if (!parsed.success) throw new RangeError('Check the barcode format, scale and text setting.')
  return parsed.output
}

export function barcodeQuery({ format, scale = 3, showText = true }: WriteBarcodeOptions) {
  return { format, scale: String(scale), showText: String(showText) }
}
