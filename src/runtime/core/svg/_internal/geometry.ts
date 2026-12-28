export interface Point {
  x: number
  y: number
}

export interface MarkerOptions {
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

export function renderRingPath(origin: Point): string {
  const { x, y } = origin
  const cutout = MARKER_SIZE - 2

  return `${renderSquarePath(origin, MARKER_SIZE)} M${x + MARKER_SIZE - 1},${y + 1}h-${cutout}v${cutout}h${cutout}z`
}
