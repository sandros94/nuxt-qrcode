import type { QrCodeGenerateResult } from 'uqr'

import {
  CENTER_SIZE,
  MARKER_SIZE,
  type MarkerOptions,
  type PixelOptions,
  type Point,
  renderRingPath,
  renderSquarePath,
} from './geometry'

export function renderPixelatedPixels(
  qr: QrCodeGenerateResult,
  { pixelSize, color, isMarker }: PixelOptions,
): string {
  const notch = pixelSize / 4
  const paths: string[] = []

  for (let row = 0; row < qr.size; row++) {
    const y = row * pixelSize
    const bottom = y + pixelSize - notch
    const above = qr.data[row - 1]
    const current = qr.data[row]
    const below = qr.data[row + 1]

    for (let column = 0; column < qr.size; column++) {
      if (!current?.[column] || isMarker(row, column)) continue

      const x = column * pixelSize
      paths.push(renderSquarePath({ x, y }, pixelSize))

      if (!above?.[column] && !current[column - 1]) {
        paths.push(`M${x + notch},${y}h-${notch}v${notch}h${notch}v-${notch}z`)
      }

      if (!above?.[column] && !current[column + 1]) {
        paths.push(`M${x + notch * 2},${y}h${notch}v${notch}h${notch}v-${notch}z`)
      }

      if (!below?.[column] && !current[column + 1]) {
        paths.push(`M${x + pixelSize},${bottom}h-${notch}v${notch}h${notch}v-${notch}z`)
      }

      if (!below?.[column] && !current[column - 1]) {
        paths.push(`M${x + notch},${bottom}h-${notch}v${notch}h${notch}v-${notch}z`)
      }
    }
  }

  return renderPixelatedPath(paths.join(''), color)
}

export function renderPixelatedRing(origin: Point, { pixelSize, color }: MarkerOptions): string {
  return renderPixelatedPath(
    `${renderRingPath(origin, pixelSize)} ${renderNotches(origin, { side: MARKER_SIZE * pixelSize, notch: pixelSize / 4 })}`,
    color,
  )
}

export function renderPixelatedCenter(origin: Point, { pixelSize, color }: MarkerOptions): string {
  const side = CENTER_SIZE * pixelSize
  return renderPixelatedPath(
    `${renderSquarePath(origin, side)} ${renderNotches(origin, { side, notch: pixelSize / 4 })}`,
    color,
  )
}

function renderNotches({ x, y }: Point, { side, notch }: { side: number; notch: number }): string {
  return [
    `M${x + notch},${y}h-${notch}v${notch}h${notch}z`,
    `M${x + side},${y}h-${notch}v${notch}h${notch}z`,
    `M${x},${y + side}h${notch}v-${notch}h-${notch}z`,
    `M${x + side - notch},${y + side}h${notch}v-${notch}h-${notch}z`,
  ].join(' ')
}

function renderPixelatedPath(path: string, color: string): string {
  return `<g shape-rendering="crispEdges">
  <path fill="${color}" d="${path}"/>
</g>`
}
