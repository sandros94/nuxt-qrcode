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
  { pixelSize, color, isMarker }: PixelOptions,
): string {
  const paths: string[] = []

  for (let row = 0; row < qr.size; row++) {
    const y = row * pixelSize

    for (let column = 0; column < qr.size; column++) {
      if (!qr.data[row]?.[column] || isMarker(row, column)) continue
      paths.push(renderSquarePath({ x: column * pixelSize, y }, pixelSize))
    }
  }

  return `<path fill="${color}" d="${paths.join('')}" shape-rendering="crispEdges"/>`
}

export function renderDefaultRing(origin: Point, { pixelSize, color }: MarkerOptions): string {
  return `<path fill="${color}" d="${renderRingPath(origin, pixelSize)}"/>`
}

export function renderDefaultCenter({ x, y }: Point, { pixelSize, color }: MarkerOptions): string {
  const side = CENTER_SIZE * pixelSize
  return `<rect x="${x}" y="${y}" width="${side}" height="${side}" fill="${color}"/>`
}
