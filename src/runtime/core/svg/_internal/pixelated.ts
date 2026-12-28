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

const notch = 0.25

export function renderPixelatedPixels(
  qr: QrCodeGenerateResult,
  { color, isMarker }: PixelOptions,
): string {
  const paths: string[] = []

  for (let row = 0; row < qr.size; row++) {
    const y = row
    const bottom = y + 1 - notch
    const above = qr.data[row - 1]
    const current = qr.data[row]
    const below = qr.data[row + 1]

    for (let column = 0; column < qr.size; column++) {
      if (!current?.[column] || isMarker(row, column)) continue

      const x = column
      paths.push(renderSquarePath({ x, y }, 1))

      if (!above?.[column] && !current[column - 1]) {
        paths.push(`M${x + notch},${y}h-${notch}v${notch}h${notch}v-${notch}z`)
      }

      if (!above?.[column] && !current[column + 1]) {
        paths.push(`M${x + notch * 2},${y}h${notch}v${notch}h${notch}v-${notch}z`)
      }

      if (!below?.[column] && !current[column + 1]) {
        paths.push(`M${x + 1},${bottom}h-${notch}v${notch}h${notch}v-${notch}z`)
      }

      if (!below?.[column] && !current[column - 1]) {
        paths.push(`M${x + notch},${bottom}h-${notch}v${notch}h${notch}v-${notch}z`)
      }
    }
  }

  return renderPixelatedPath(paths.join(''), color)
}

export function renderPixelatedRing(origin: Point, { color }: MarkerOptions): string {
  return renderPixelatedPath(
    `${renderRingPath(origin)} ${renderNotches(origin, MARKER_SIZE)}`,
    color,
  )
}

export function renderPixelatedCenter(origin: Point, { color }: MarkerOptions): string {
  return renderPixelatedPath(
    `${renderSquarePath(origin, CENTER_SIZE)} ${renderNotches(origin, CENTER_SIZE)}`,
    color,
  )
}

function renderNotches({ x, y }: Point, side: number): string {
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
