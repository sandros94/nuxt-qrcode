// Frame scheduling, duplicate suppression and tracking ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { BarcodeFormat, DetectedBarcode } from 'barcode-detector/pure'
import { watch } from 'vue'

import type { QRcodeReaderError } from '../../errors'
import { createReader } from './_detector'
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
  // Native detect() isn't cancellable. Keep one slot per camera, even across format changes.
  let busy = false
  return watch(
    () => options.formats,
    (formats, _, onCleanup) => {
      options.canvas.width = 0
      if (!formats.length) return
      const controller = new AbortController()
      const { signal } = controller
      const isNew = visibleCodes()
      let cancel: (() => void) | undefined
      onCleanup(() => {
        controller.abort()
        cancel?.()
      })

      createReader(formats, signal)
        .then((detector) => {
          if (signal.aborted) return
          cancel = frames(video, options, async (time) => {
            if (busy) return false
            busy = true
            try {
              const codes = await detector.detect(video)
              if (!signal.aborted) {
                if (isNew(codes, time)) options.onDetect(codes)
                if (options.track && codes.length) {
                  paint(video, { canvas: options.canvas, track: options.track, codes })
                } else if (options.canvas.width) {
                  options.canvas.width = 0
                }
              }
            } catch (cause) {
              fail(cause)
            } finally {
              busy = false
            }
            return true
          })
        })
        .catch(fail)

      function fail(cause: unknown) {
        if (!signal.aborted) options.onError(toReaderError(cause, 'PREVIEW_FAILED'))
      }
    },
    { immediate: true },
  )
}

function frames(
  video: HTMLVideoElement,
  options: ScanOptions,
  attempt: (time: number) => Promise<boolean>,
) {
  let lastTime = performance.now()
  let stopped = false
  let id = requestAnimationFrame(tick)

  async function tick(time: number) {
    if (stopped) return
    const interval = options.track ? 40 : 500
    if (video.readyState >= 2 && time - lastTime >= interval && (await attempt(time)))
      lastTime = time
    if (!stopped) id = requestAnimationFrame(tick)
  }

  return () => {
    stopped = true
    cancelAnimationFrame(id)
  }
}

function visibleCodes() {
  let previous = new Set<string>()
  let emptySince: number | undefined
  return (codes: DetectedBarcode[], time: number) => {
    if (codes.length) {
      emptySince = undefined
      const keys = codes.map(({ format, rawValue }) => `${format}:${rawValue}`)
      const hasNewCode = keys.some((key) => !previous.has(key))
      previous = new Set(keys)
      return hasNewCode
    }
    // Ignore a blurry frame. Allow a deliberate rescan.
    emptySince ??= time
    if (time - emptySince >= 1000) previous.clear()
    return false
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
