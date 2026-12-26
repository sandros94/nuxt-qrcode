import { createDotRenderer } from './dots'
import { CENTER_SIZE, clampFraction, MARKER_SIZE, type MarkerOptions, type Point } from './geometry'

export function renderCircleRing(
  { x, y }: Point,
  { pixelSize, color, radius }: MarkerOptions,
): string {
  const side = (MARKER_SIZE - 1) * pixelSize
  const inset = pixelSize / 2

  return `<rect x="${x + inset}" y="${y + inset}" width="${side}" height="${side}" rx="${clampFraction(radius) * (side / 2)}" fill="none" stroke="${color}" stroke-width="${pixelSize}"/>`
}

export function renderCircleCenter(origin: Point, options: MarkerOptions): string {
  return createDotRenderer({
    ...options,
    pixelSize: CENTER_SIZE * options.pixelSize,
    pixelPadding: 0,
  })(origin)
}
