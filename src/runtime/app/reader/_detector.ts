import type { BarcodeDetector, BarcodeFormat } from 'barcode-detector/pure'

import { scanFormats } from '../_internal/formats'
import { toReaderError } from './_errors'

export type Detector = Pick<BarcodeDetector, 'detect'>

const inactive: Detector = { detect: async () => [] }

export async function createReader(
  requested: readonly BarcodeFormat[],
  signal?: AbortSignal,
): Promise<Detector> {
  const formats = scanFormats(requested)
  if (!formats.length || signal?.aborted) return inactive

  const { BarcodeDetector: Native } = globalThis as typeof globalThis & {
    BarcodeDetector?: typeof BarcodeDetector
  }
  if (!Native) return createFallback(formats, signal)

  let detector: Detector
  try {
    const supported = await Native.getSupportedFormats()
    if (signal?.aborted) return inactive

    // Native detectors can report ISBNs as EAN-13. Never widen an ISBN-only request.
    const nativeFormats =
      formats.includes('ean_13') && !supported.includes('isbn')
        ? formats.filter((format) => format !== 'isbn')
        : formats

    if (!nativeFormats.every((format) => supported.includes(format)))
      return createFallback(formats, signal)
    detector = new Native({ formats: nativeFormats })
  } catch {
    return createFallback(formats, signal)
  }

  let fallback: Promise<Detector> | undefined
  return {
    async detect(input) {
      if (!fallback) {
        try {
          return await detector.detect(input)
        } catch {
          fallback ??= createFallback(formats, signal).catch((cause: unknown) => {
            fallback = undefined
            throw cause
          })
        }
      }

      const reader = await fallback
      return signal?.aborted ? [] : reader.detect(input)
    },
  }
}

async function createFallback(
  formats: readonly BarcodeFormat[],
  signal?: AbortSignal,
): Promise<Detector> {
  if (signal?.aborted) return inactive
  let detector: Detector
  try {
    const { loadDetector } = await import('./_fallback')
    if (signal?.aborted) return inactive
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
