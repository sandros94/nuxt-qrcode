import type { QrCodeGenerateResult } from 'uqr'

import {
  CENTER_SIZE,
  clampFraction,
  MARKER_SIZE,
  type MarkerOptions,
  type PixelOptions,
  type Point,
} from './geometry'

export function renderRoundedPixels(
  qr: QrCodeGenerateResult,
  { pixelSize, color, radius, isMarker }: PixelOptions,
): string {
  const { data, size } = qr
  const { corner, curve } = resolveCorner({ radius, pixelSize })
  const paths: string[] = []

  const visited = new Uint8Array(size * size)
  const pending: [number, number][] = []
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      if (!data[row]?.[column] || visited[row * size + column] || isMarker(row, column)) continue

      // Preserve the path order within each connected region.
      pending.push([row, column])

      for (let cell = pending.pop(); cell; cell = pending.pop()) {
        const [rowIndex, columnIndex] = cell
        const index = rowIndex * size + columnIndex
        if (!data[rowIndex]?.[columnIndex] || visited[index]) continue
        visited[index] = 1

        const x = columnIndex * pixelSize
        const y = rowIndex * pixelSize
        const right = x + pixelSize
        const bottom = y + pixelSize

        const hasTop = data[rowIndex - 1]?.[columnIndex]
        const hasRight = data[rowIndex]?.[columnIndex + 1]
        const hasBottom = data[rowIndex + 1]?.[columnIndex]
        const hasLeft = data[rowIndex]?.[columnIndex - 1]

        if (hasLeft || hasTop) {
          paths.push(`M${x},${y}`)
        } else {
          paths.push(`M${x},${y + corner}`)
          paths.push(`C${x},${y + corner - curve} ${x + corner - curve},${y} ${x + corner},${y}`)
        }

        if (hasTop || hasRight) {
          paths.push(`L${right},${y}`)
        } else {
          paths.push(`L${right - corner},${y}`)
          paths.push(
            `C${right - corner + curve},${y} ${right},${y + corner - curve} ${right},${y + corner}`,
          )
        }

        if (hasRight || hasBottom) {
          paths.push(`L${right},${bottom}`)
        } else {
          paths.push(`L${right},${bottom - corner}`)
          paths.push(
            `C${right},${bottom - corner + curve} ${right - corner + curve},${bottom} ${right - corner},${bottom}`,
          )
        }

        if (hasBottom || hasLeft) {
          paths.push(`L${x},${bottom}`)
        } else {
          paths.push(`L${x + corner},${bottom}`)
          paths.push(
            `C${x + corner - curve},${bottom} ${x},${bottom - corner + curve} ${x},${bottom - corner}`,
          )
        }

        paths.push('Z')

        pending.push(
          [rowIndex - 1, columnIndex],
          [rowIndex, columnIndex + 1],
          [rowIndex + 1, columnIndex],
          [rowIndex, columnIndex - 1],
        )
      }
    }
  }

  return `<path fill="${color}" d="${paths.join(' ')}"/>`
}

export function renderRoundedRing(
  origin: Point,
  { pixelSize, color, radius }: MarkerOptions,
): string {
  const corners = resolveCorner({ radius, pixelSize })
  const outer = renderRoundedSquare(origin, { side: MARKER_SIZE * pixelSize, ...corners })
  const cutout = renderRoundedSquare(
    { x: origin.x + pixelSize, y: origin.y + pixelSize },
    { side: (MARKER_SIZE - 2) * pixelSize, ...corners, reversed: true },
  )

  return `<path fill="${color}" d="${outer} ${cutout}"/>`
}

export function renderRoundedCenter(
  origin: Point,
  { pixelSize, color, radius }: MarkerOptions,
): string {
  const path = renderRoundedSquare(origin, {
    side: CENTER_SIZE * pixelSize,
    ...resolveCorner({ radius, pixelSize }),
  })

  return `<path fill="${color}" d="${path}"/>`
}

function resolveCorner({ radius, pixelSize }: Pick<MarkerOptions, 'radius' | 'pixelSize'>) {
  const corner = (clampFraction(radius) * pixelSize) / 2
  return { corner, curve: corner * (4 / 3) * Math.tan(Math.PI / 8) }
}

function renderRoundedSquare(
  { x, y }: Point,
  {
    side,
    corner,
    curve,
    reversed,
  }: ReturnType<typeof resolveCorner> & { side: number; reversed?: boolean },
): string {
  const start = reversed ? x + side : x
  const end = reversed ? x : x + side
  const offset = reversed ? -corner : corner
  const control = reversed ? -curve : curve
  const bottom = y + side

  return [
    `M${start + offset},${y}`,
    `H${end - offset}`,
    `C${end - offset + control},${y} ${end},${y + corner - curve} ${end},${y + corner}`,
    `V${bottom - corner}`,
    `C${end},${bottom - corner + curve} ${end - offset + control},${bottom} ${end - offset},${bottom}`,
    `H${start + offset}`,
    `C${start + offset - control},${bottom} ${start},${bottom - corner + curve} ${start},${bottom - corner}`,
    `V${y + corner}`,
    `C${start},${y + corner - curve} ${start + offset - control},${y} ${start + offset},${y}`,
    'Z',
  ].join(' ')
}
