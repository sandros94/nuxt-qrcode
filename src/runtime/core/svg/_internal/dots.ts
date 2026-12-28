import type { QrCodeGenerateResult } from 'uqr'

import { clampFraction, type MarkerOptions, type PixelOptions, type Point } from './geometry'

export function renderDotPixels(qr: QrCodeGenerateResult, options: PixelOptions): string {
  const { isMarker, border } = options
  const end = qr.size - border
  const renderDot = createDotRenderer(options)
  let svg = ''

  for (let row = border; row < end; row++) {
    for (let column = border; column < end; column++) {
      if (!qr.data[row]?.[column] || isMarker(row, column)) continue
      svg += renderDot({ x: column, y: row })
    }
  }

  return svg
}

export function createDotRenderer({
  color,
  radius,
  pixelPadding,
  size = 1,
}: MarkerOptions & { size?: number }): (origin: Point) => string {
  const inset = (clampFraction(pixelPadding) * size) / 2
  const side = size - 2 * inset
  const corner = (clampFraction(radius) * side) / 2

  return ({ x, y }) => `<rect
    x="${x + inset}"
    y="${y + inset}"
    width="${side}"
    height="${side}"
    rx="${corner}"
    fill="${color}"
  />`
}
