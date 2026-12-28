import type { QrCodeGenerateResult } from 'uqr'

import {
  CENTER_SIZE,
  type MarkerOptions,
  type PixelOptions,
  type Point,
  renderRingPath,
  renderSquarePath,
} from './geometry'

export function renderDefaultPixels(
  qr: QrCodeGenerateResult,
  { color, isMarker }: PixelOptions,
): string {
  const paths: string[] = []

  for (let row = 0; row < qr.size; row++) {
    for (let column = 0; column < qr.size; column++) {
      if (!qr.data[row]?.[column] || isMarker(row, column)) continue
      paths.push(renderSquarePath({ x: column, y: row }, 1))
    }
  }

  return `<path fill="${color}" d="${paths.join('')}" shape-rendering="crispEdges"/>`
}

export function renderDefaultRing(origin: Point, { color }: MarkerOptions): string {
  return `<path fill="${color}" d="${renderRingPath(origin)}"/>`
}

export function renderDefaultCenter({ x, y }: Point, { color }: MarkerOptions): string {
  return `<rect x="${x}" y="${y}" width="${CENTER_SIZE}" height="${CENTER_SIZE}" fill="${color}"/>`
}
