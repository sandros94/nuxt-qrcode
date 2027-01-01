import type { BarcodeFormat } from '../_internal/publication'
import { DEFAULT_READER_FORMATS } from './_internal/formats'
import { createReader, type Detector } from './reader/_detector'

export { QRcodeReaderError, type QRcodeReaderErrorCode } from '../errors'
export { BARCODE_READER_FORMATS } from './_internal/formats'
export type { BarcodeFormat, Detector }
export type { DetectedBarcode, Point2D } from 'barcode-detector/pure'

/**
 * Prefer native detection and fall back to the local reader for unsupported formats or inputs.
 * ISBN and ISMN select matching EAN-13 numbers without changing the reported barcode format.
 * Pass an empty list to return no matches without starting a detector.
 * Creation and detection reject with `QRcodeReaderError`. No matches resolve to an empty array.
 */
export function createDetector(
  requested: readonly BarcodeFormat[] = DEFAULT_READER_FORMATS,
): Promise<Detector> {
  return createReader(requested)
}
