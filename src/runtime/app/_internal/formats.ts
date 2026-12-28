import type { BarcodeFormat } from 'barcode-detector/pure'

export const DEFAULT_READER_FORMATS = ['qr_code'] as const satisfies readonly BarcodeFormat[]

// A detector can report 'unknown', but it isn't a format to search for.
export function scanFormats(formats: readonly BarcodeFormat[]): BarcodeFormat[] {
  return [...new Set(formats.filter((format) => format !== 'unknown'))]
}

export const BARCODE_READER_FORMATS = [
  'isbn',
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
] as const satisfies readonly BarcodeFormat[]
