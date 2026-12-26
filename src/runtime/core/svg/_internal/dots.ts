import type { QrCodeGenerateResult } from 'uqr'

import {
  CENTER_SIZE,
  clampFraction,
  MARKER_SIZE,
  type MarkerOptions,
  type PixelOptions,
  type Point,
} from './geometry'

export function renderDotPixels(qr: QrCodeGenerateResult, options: PixelOptions): string {
  const { pixelSize, isMarker, border } = options
  const end = qr.size - border
  const renderDot = createDotRenderer(options)
  let svg = ''

  for (let row = border; row < end; row++) {
    const y = row * pixelSize

    for (let column = border; column < end; column++) {
      if (!qr.data[row]?.[column] || isMarker(row, column)) continue
      svg += renderDot({ x: column * pixelSize, y })
    }
  }

  return svg
}

export function renderDotRing({ x, y }: Point, options: MarkerOptions): string {
  const renderDot = createDotRenderer(options)
  let svg = ''

  for (let column = 0; column < MARKER_SIZE; column++) {
    const left = column * options.pixelSize + x
    const step = column === 0 || column === MARKER_SIZE - 1 ? 1 : MARKER_SIZE - 1

    for (let row = 0; row < MARKER_SIZE; row += step) {
      svg += renderDot({ x: left, y: row * options.pixelSize + y })
    }
  }

  return svg
}

export function renderDotCenter({ x, y }: Point, options: MarkerOptions): string {
  const renderDot = createDotRenderer(options)
  let svg = ''

  for (let column = 0; column < CENTER_SIZE; column++) {
    const left = column * options.pixelSize + x

    for (let row = 0; row < CENTER_SIZE; row++) {
      svg += renderDot({ x: left, y: row * options.pixelSize + y })
    }
  }

  return svg
}

export function createDotRenderer({
  pixelSize,
  color,
  radius,
  pixelPadding,
}: MarkerOptions): (origin: Point) => string {
  const inset = (clampFraction(pixelPadding) * pixelSize) / 2
  const side = pixelSize - 2 * inset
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
