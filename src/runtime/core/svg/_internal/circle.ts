import { createDotRenderer } from './dots'
import { CENTER_SIZE, clampFraction, MARKER_SIZE, type MarkerOptions, type Point } from './geometry'

export function renderCircleRing({ x, y }: Point, { color, radius }: MarkerOptions): string {
  const side = MARKER_SIZE - 1
  const inset = 0.5

  return `<rect x="${x + inset}" y="${y + inset}" width="${side}" height="${side}" rx="${clampFraction(radius) * (side / 2)}" fill="none" stroke="${color}" stroke-width="1"/>`
}

export function renderCircleCenter(origin: Point, options: MarkerOptions): string {
  return createDotRenderer({
    ...options,
    size: CENTER_SIZE,
    pixelPadding: 0,
  })(origin)
}
