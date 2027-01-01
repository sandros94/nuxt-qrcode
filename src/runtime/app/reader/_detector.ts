import type {
  BarcodeDetector,
  BarcodeFormat as DecoderFormat,
  DetectedBarcode,
} from 'barcode-detector/pure'

import { type BarcodeFormat, publicationType } from '../../_internal/publication'
import { scanFormats } from '../_internal/formats'
import { toReaderError } from './_errors'

export type Detector = Pick<BarcodeDetector, 'detect'>

const inactive: Detector = { detect: async () => [] }

export async function createReader(
  requested: readonly BarcodeFormat[],
  signal?: AbortSignal,
): Promise<Detector> {
  const selected = scanFormats(requested)
  if (!selected.length || signal?.aborted) return inactive

  const publications = selected.includes('isbn') || selected.includes('ismn')
  const allEAN = selected.some((format) =>
    ['ean_13', 'ean_upc', 'retail_codes', 'linear_codes', 'any'].includes(format),
  )
  const formats = new Set<DecoderFormat>()
  for (const format of selected) {
    if (format === 'isbn' || format === 'ismn') {
      if (!allEAN) formats.add('ean_13')
    } else formats.add(format)
  }

  const detector = await openDetector([...formats], signal)
  if (!publications || allEAN) return detector

  function matches({ format, rawValue }: DetectedBarcode) {
    if (format !== 'ean_13' && format !== 'isbn') return true
    // ZXing reports UPC-A as zero-prefixed EAN-13 when both are enabled.
    if (selected.includes('upc_a') && /^0\d{12}$/.test(rawValue)) return true
    const family = publicationType(rawValue)
    return family !== undefined && selected.includes(family)
  }

  return {
    async detect(input) {
      return (await detector.detect(input)).filter(matches)
    },
  }
}

async function openDetector(formats: DecoderFormat[], signal?: AbortSignal): Promise<Detector> {
  const { BarcodeDetector: Native } = globalThis as typeof globalThis & {
    BarcodeDetector?: typeof BarcodeDetector
  }
  if (!Native) return createFallback(formats, signal)

  let detector: Detector
  try {
    const supported = await Native.getSupportedFormats()
    if (signal?.aborted) return inactive
    if (!formats.every((format) => supported.includes(format)))
      return createFallback(formats, signal)
    detector = new Native({ formats })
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
  formats: readonly DecoderFormat[],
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
