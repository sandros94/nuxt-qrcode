import type { BarcodeFormat as DecoderFormat } from 'barcode-detector/pure'

/** Reader selections include publication identifiers as well as physical barcode formats. */
export type BarcodeFormat = DecoderFormat | 'ismn'

/** Check the structure, not the registration or assignment of the number. */
export function publicationType(digits: string): 'isbn' | 'ismn' | undefined {
  if (!/^97[89]\d{10}$/.test(digits)) return undefined

  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    sum += Number(digits[i]) * (i % 2 ? 3 : 1)
  }
  if (sum % 10) return undefined

  return digits.startsWith('9790') ? 'ismn' : 'isbn'
}
