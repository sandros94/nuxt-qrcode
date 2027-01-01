import type { CreatableBarcodeFormat, writeBarcode as writeWithZXing } from 'zxing-wasm/writer'

import { type BarcodeFormat, publicationType } from './_internal/publication'
import { BarcodeWriterError } from './errors'

export { BarcodeWriterError, type BarcodeWriterErrorCode } from './errors'

const formats = {
  isbn: 'ISBN',
  ismn: 'EAN13',
  ean_13: 'EAN13',
  ean_8: 'EAN8',
  upc_a: 'UPCA',
  upc_e: 'UPCE',
  code_128: 'Code128',
} as const satisfies Partial<Record<BarcodeFormat, CreatableBarcodeFormat>>

export type WritableBarcodeFormat = keyof typeof formats

export interface WriteBarcodeOptions {
  format: WritableBarcodeFormat
  /** Module width in pixels, from 1 to 8. Defaults to 3. */
  scale?: number
  /** Print the human-readable label below the bars. Defaults to true. */
  showText?: boolean
}

/**
 * Render a complete retail identifier or Code 128 text as an SVG, loading only the local writer.
 * @throws {RangeError} If the identifier, format or scale is invalid.
 * @throws {BarcodeWriterError} If the writer cannot load or produce an SVG.
 */
export async function writeBarcode(
  value: string,
  { format, scale = 3, showText = true }: WriteBarcodeOptions,
): Promise<string> {
  if (!Object.hasOwn(formats, format)) throw new RangeError('Choose a supported barcode format.')
  if (!Number.isInteger(scale) || scale < 1 || scale > 8) {
    throw new RangeError('Set scale to an integer from 1 to 8.')
  }
  if (typeof value !== 'string' || !patterns[format].test(value)) {
    throw new RangeError(
      format === 'code_128'
        ? 'Provide 1 to 200 printable ASCII characters for Code 128.'
        : `Provide a complete ${format} identifier including its check digit, without separators.`,
    )
  }

  if (format === 'ismn' && value.startsWith('M')) value = `9790${value.slice(1)}`
  // ZXing validates ISBN-10 before converting it. Its first four digits aren't a prefix.
  if ((format === 'ismn' || format === 'isbn') && value.length === 13) {
    const family = publicationType(value)
    if (!family) throw new RangeError(`Check the ${format.toUpperCase()} prefix and check digit.`)
    if (family !== format) throw new RangeError(`Use format '${family}' for this identifier.`)
  }

  let write: typeof writeWithZXing
  try {
    const { loadWriter } = await import('./writer/_zxing')
    write = await loadWriter()
  } catch (cause) {
    throw new BarcodeWriterError('WRITER_LOAD_FAILED', { cause })
  }

  const { svg, error } = await write(value, {
    format: formats[format],
    scale,
    addHRT: showText,
    addQuietZones: true,
  }).catch((cause: unknown) => {
    throw new BarcodeWriterError('WRITE_FAILED', { cause })
  })
  if (error) throw new RangeError(`Cannot write ${format}: ${error}`)
  const start = svg.indexOf('<svg ')
  if (start < 0) throw new BarcodeWriterError('WRITE_FAILED')
  return svg.slice(start).trimEnd()
}

// ZXing pads short retail codes and can replace unsupported UPC-E number systems.
const patterns: Record<WritableBarcodeFormat, RegExp> = {
  isbn: /^(?:\d{9}[\dX]|\d{13})$/,
  ismn: /^(?:M\d{9}|\d{13})$/,
  ean_13: /^\d{13}$/,
  ean_8: /^\d{8}$/,
  upc_a: /^\d{12}$/,
  upc_e: /^[01]\d{7}$/,
  code_128: /^[ -~]{1,200}$/,
}
