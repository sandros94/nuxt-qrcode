export interface Point {
  x: number
  y: number
}

export interface MarkerOptions {
  pixelSize: number
  color: string
  radius: number
  pixelPadding: number
}

export interface PixelOptions extends MarkerOptions {
  border: number
  isMarker: (row: number, column: number) => boolean
}

export const MARKER_SIZE = 7
export const CENTER_SIZE = 3
export const CENTER_OFFSET = (MARKER_SIZE - CENTER_SIZE) / 2

export function clampFraction(fraction: number): number {
  return Math.max(0, Math.min(1, fraction))
}

export function renderSquarePath({ x, y }: Point, side: number): string {
  return `M${x},${y}h${side}v${side}h-${side}z`
}

export function renderRingPath(origin: Point, pixelSize: number): string {
  const { x, y } = origin
  const cutout = (MARKER_SIZE - 2) * pixelSize

  return `${renderSquarePath(origin, MARKER_SIZE * pixelSize)} M${x + (MARKER_SIZE - 1) * pixelSize},${y + pixelSize}h-${cutout}v${cutout}h${cutout}z`
}
