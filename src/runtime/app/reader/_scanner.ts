// Frame scheduling, duplicate suppression and tracking ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { DetectedBarcode } from 'barcode-detector/pure'
import { watch } from 'vue'

import type { BarcodeFormat } from '../../_internal/publication'
import type { QRcodeReaderError } from '../../errors'
import { createReader } from './_detector'
import { toReaderError } from './_errors'
import { preview } from './_preview'

export type Track = (detectedCodes: DetectedBarcode[], ctx: CanvasRenderingContext2D) => void

interface ScanOptions {
  formats: readonly BarcodeFormat[]
  canvas: HTMLCanvasElement
  track?: Track
  scanInterval?: number
  scanArea?: 'preview' | 'frame'
  onDetect: (codes: DetectedBarcode[]) => void
  onError: (error: QRcodeReaderError) => void
}

export function scan(video: HTMLVideoElement, options: ScanOptions): () => void {
  const read = preview(video, options.canvas)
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
            const area = options.scanArea ?? 'preview'
            try {
              const frame = await read(detector, area)
              if (frame && !signal.aborted && area === (options.scanArea ?? 'preview')) {
                if (isNew(frame.codes, time)) options.onDetect(frame.codes)
                frame.paint(options.track)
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
  const presented = typeof video.requestVideoFrameCallback === 'function'
  let id: number
  let stopped = false
  let previous: number | undefined
  let count = 0
  let lastFrame = -Infinity
  let lastTime = -Infinity

  function schedule() {
    id = presented ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick)
  }

  async function tick(time: number, metadata?: VideoFrameCallbackMetadata) {
    if (stopped) return
    if (video.readyState >= 2) {
      const frame =
        metadata?.presentedFrames ??
        (video.getVideoPlaybackQuality?.().totalVideoFrames || video.currentTime)
      if (frame !== previous) {
        previous = frame
        const index = metadata?.presentedFrames ?? ++count
        const interval = options.scanInterval
        const due =
          interval === undefined
            ? options.track || index - lastFrame >= 2
            : time - lastTime >= interval
        if (due && (await attempt(time))) {
          lastTime = time
          lastFrame = index
        }
      }
    }
    if (!stopped) schedule()
  }

  schedule()
  return () => {
    stopped = true
    if (presented) video.cancelVideoFrameCallback(id)
    else cancelAnimationFrame(id)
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
