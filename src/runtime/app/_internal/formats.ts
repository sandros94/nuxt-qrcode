import type { BarcodeFormat } from 'barcode-detector/pure'

export const DEFAULT_READER_FORMATS = ['qr_code'] as const satisfies readonly BarcodeFormat[]
