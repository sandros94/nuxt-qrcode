import type { DetectedBarcode, Point2D } from 'barcode-detector/pure'

import type { Detector } from './_detector'
import type { Track } from './_scanner'

/** The stream uses a centered object-fit: cover video and an overlay of the same size. */
export function preview(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  let crop: HTMLCanvasElement | undefined

  return async (detector: Detector, area: 'preview' | 'frame') => {
    const { offsetWidth: width, offsetHeight: height, videoWidth, videoHeight } = video
    if (area === 'preview' && (!width || !height || !videoWidth || !videoHeight)) return undefined
    const scale = Math.max(width / videoWidth, height / videoHeight)
    const left = (videoWidth * scale - width) / 2
    const top = (videoHeight * scale - height) / 2
    const x = area === 'preview' ? Math.ceil(left / scale) : 0
    const y = area === 'preview' ? Math.ceil(top / scale) : 0
    let codes: DetectedBarcode[]
    if (x > 0 || y > 0) {
      crop ??= document.createElement('canvas')
      const w = videoWidth - 2 * x
      const h = videoHeight - 2 * y
      if (w < 1 || h < 1) return undefined
      if (crop.width !== w) crop.width = w
      if (crop.height !== h) crop.height = h
      const context = crop.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('Enable 2D canvas support to scan the visible preview.')
      context.drawImage(video, x, y, w, h, 0, 0, w, h)
      codes = (await detector.detect(crop)).map((code) => transform(code, { scale: 1, x, y }))
    } else {
      codes = await detector.detect(video)
    }

    // Don't report a crop or paint an overlay that no longer matches the preview.
    if (
      videoWidth !== video.videoWidth ||
      videoHeight !== video.videoHeight ||
      width !== video.offsetWidth ||
      height !== video.offsetHeight
    )
      return undefined

    function paint(track?: Track) {
      if (!track || !codes.length || !width || !height) {
        if (canvas.width) canvas.width = 0
        return
      }
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Enable 2D canvas support or disable barcode tracking.')
      track(
        codes.map((code) => transform(code, { scale, x: -left, y: -top })),
        context,
      )
    }

    return { codes, paint }
  }
}

function transform(
  code: DetectedBarcode,
  { scale, x, y }: Point2D & { scale: number },
): DetectedBarcode {
  const {
    cornerPoints: [a, b, c, d],
    boundingBox,
  } = code
  const point = (p: Point2D) => ({ x: p.x * scale + x, y: p.y * scale + y })
  return {
    ...code,
    cornerPoints: [point(a), point(b), point(c), point(d)],
    boundingBox: DOMRectReadOnly.fromRect({
      ...point(boundingBox),
      width: boundingBox.width * scale,
      height: boundingBox.height * scale,
    }),
  }
}
