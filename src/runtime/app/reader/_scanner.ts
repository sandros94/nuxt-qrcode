// Frame scheduling, duplicate suppression and tracking ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { BarcodeFormat, DetectedBarcode } from 'barcode-detector/pure'

import type { QRcodeReaderError } from '../../errors'
import { createDetector } from '../detector'
import { toReaderError } from './_errors'

export type Track = (detectedCodes: DetectedBarcode[], ctx: CanvasRenderingContext2D) => void

interface ScanOptions {
  formats: readonly BarcodeFormat[]
  canvas: HTMLCanvasElement
  track?: Track
  onDetect: (codes: DetectedBarcode[]) => void
  onError: (error: QRcodeReaderError) => void
}

export function scan(video: HTMLVideoElement, options: ScanOptions): () => void {
  let stopped = false
  let frame: number | undefined
  let lastScan = performance.now()
  let previous = new Set<string>()
  let emptySince: number | undefined

  function fail(cause: unknown) {
    // Detector errors already carry a code. Drawing and tracking can also fail.
    if (!stopped) options.onError(toReaderError(cause, 'PREVIEW_FAILED'))
  }

  createDetector(options.formats)
    .then((detector) => {
      if (stopped) return

      async function readFrame(time: number) {
        if (stopped) return

        const interval = options.track ? 40 : 500
        if (video.readyState >= 2 && time - lastScan >= interval) {
          lastScan = time

          try {
            const codes = await detector.detect(video)
            if (stopped) return

            if (codes.length) {
              emptySince = undefined
              const keys = codes.map(({ format, rawValue }) => `${format}:${rawValue}`)
              const hasNewCode = keys.some((key) => !previous.has(key))
              previous = new Set(keys)
              if (hasNewCode) options.onDetect(codes)
            } else if (previous.size) {
              // Ignore a blurry frame at either scan rate. Allow a deliberate rescan.
              emptySince ??= time
              if (time - emptySince >= 1000) previous.clear()
            }

            if (options.track && codes.length) {
              paint(video, { canvas: options.canvas, track: options.track, codes })
            } else if (options.canvas.width) {
              options.canvas.width = 0
            }
          } catch (cause) {
            fail(cause)
            return
          }
        }

        if (!stopped) frame = requestAnimationFrame(readFrame)
      }

      frame = requestAnimationFrame(readFrame)
    })
    .catch(fail)

  return () => {
    stopped = true
    if (frame !== undefined) cancelAnimationFrame(frame)
  }
}

function paint(
  video: HTMLVideoElement,
  {
    canvas,
    track,
    codes,
  }: {
    canvas: HTMLCanvasElement
    track: Track
    codes: DetectedBarcode[]
  },
) {
  const { offsetWidth, offsetHeight, videoWidth, videoHeight } = video
  if (!videoWidth || !videoHeight) return

  // Match the scaling and centered crop of object-fit: cover.
  const scale = Math.max(offsetWidth / videoWidth, offsetHeight / videoHeight)
  const offsetX = (offsetWidth - videoWidth * scale) / 2
  const offsetY = (offsetHeight - videoHeight * scale) / 2

  function project({ x, y }: { x: number; y: number }) {
    return {
      x: Math.floor(Math.floor(x * scale) + offsetX),
      y: Math.floor(Math.floor(y * scale) + offsetY),
    }
  }

  const projected = codes.map(({ cornerPoints, boundingBox, ...code }) => ({
    ...code,
    cornerPoints: [
      project(cornerPoints[0]),
      project(cornerPoints[1]),
      project(cornerPoints[2]),
      project(cornerPoints[3]),
    ] satisfies DetectedBarcode['cornerPoints'],
    boundingBox: DOMRectReadOnly.fromRect({
      ...project(boundingBox),
      width: Math.floor(boundingBox.width * scale),
      height: Math.floor(boundingBox.height * scale),
    }),
  }))

  canvas.width = offsetWidth
  canvas.height = offsetHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Enable 2D canvas support or disable barcode tracking.')

  track(projected, context)
}
