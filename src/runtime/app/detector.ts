import type { BarcodeDetector, BarcodeFormat } from 'barcode-detector/pure'

import { DEFAULT_READER_FORMATS, scanFormats } from './_internal/formats'
import { toReaderError } from './reader/_errors'

export { QRcodeReaderError, type QRcodeReaderErrorCode } from '../errors'
export type { BarcodeFormat, DetectedBarcode, Point2D } from 'barcode-detector/pure'
export type Detector = Pick<BarcodeDetector, 'detect'>

/**
 * Prefer native detection and fall back to the local reader for unsupported formats or inputs.
 * Pass an empty list to return no matches without starting a detector.
 * Creation and detection reject with `QRcodeReaderError`. No matches resolve to an empty array.
 */
export async function createDetector(
  requested: readonly BarcodeFormat[] = DEFAULT_READER_FORMATS,
): Promise<Detector> {
  const formats = scanFormats(requested)
  if (!formats.length) return { detect: () => Promise.resolve([]) }

  const { BarcodeDetector: Native } = globalThis as typeof globalThis & {
    BarcodeDetector?: typeof BarcodeDetector
  }
  if (!Native) return createFallback(formats)

  let detector: Detector
  try {
    const supported = await Native.getSupportedFormats()
    if (!formats.every((format) => supported.includes(format))) return createFallback(formats)
    detector = new Native({ formats: [...formats] })
  } catch {
    return createFallback(formats)
  }

  let fallback: Promise<Detector> | undefined
  return {
    async detect(input) {
      if (!fallback) {
        try {
          return await detector.detect(input)
        } catch {
          fallback ??= createFallback(formats).catch((cause: unknown) => {
            fallback = undefined
            throw cause
          })
        }
      }

      return (await fallback).detect(input)
    },
  }
}

async function createFallback(formats: readonly BarcodeFormat[]): Promise<Detector> {
  let detector: Detector
  try {
    const { loadDetector } = await import('./reader/_fallback')
    detector = await loadDetector(formats)
  } catch (cause) {
    throw toReaderError(cause, 'DETECTOR_LOAD_FAILED')
  }

  return {
    async detect(input) {
      try {
        return await detector.detect(input)
      } catch (cause) {
        throw toReaderError(cause, 'DETECTION_FAILED')
      }
    },
  }
}
