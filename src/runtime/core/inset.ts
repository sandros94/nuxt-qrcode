import { QrCodeDataType, type QrCodeGenerateResult } from 'uqr'

export interface QRcodeInsetContext {
  /** Width and height of the inner square in modules after padding. */
  size: number
}

/** Choose one source or omit both to reserve a blank cutout. */
export type QRcodeInset = {
  /** Odd cutout width in modules. Defaults to 5 or the largest smaller width that fits. */
  modules?: number
  /** Clear space inside each edge of the cutout, in modules. Defaults to 0.25. */
  padding?: number
} & (
  | {
      /** Trusted image reference or Base64 image data URL. */
      image?: string
      render?: never
    }
  | {
      image?: never
      /** Return trusted SVG markup for the inner square. Never interpolate unchecked input. */
      render: (context: QRcodeInsetContext) => string
    }
)

function maxInsetWidth(qr: QrCodeGenerateResult): number {
  const center = (qr.size - 1) / 2
  const symbol = 17 + 4 * qr.version
  const radius = Math.floor((symbol / 4 - 1) / 2)

  // A centered square reaches a reserved cell when its radius reaches the larger axis distance.
  let limit = radius
  for (let y = -radius; y <= radius; y++) {
    const row = qr.types[center + y]
    for (let x = -radius; x <= radius; x++) {
      if (row?.[center + x] === QrCodeDataType.Data) continue
      limit = Math.min(limit, Math.max(Math.abs(x), Math.abs(y)) - 1)
    }
  }
  return Math.max(0, 2 * limit + 1)
}

export function placeInset(qr: QrCodeGenerateResult, inset: QRcodeInset) {
  const max = maxInsetWidth(qr)
  if (!max) {
    throw new RangeError(
      `Version ${qr.version} has a central alignment pattern. Set inset to false or choose a different QR version.`,
    )
  }

  const { modules = Math.min(5, max), padding = 0.25 } = inset
  if (!Number.isInteger(modules) || modules < 1 || modules % 2 !== 1 || modules > max) {
    throw new RangeError(
      `Choose an odd inset width from 1 to ${max} modules for QR version ${qr.version}.`,
    )
  }
  if (!Number.isFinite(padding) || padding < 0 || padding * 2 >= modules) {
    throw new RangeError('Use nonnegative inset padding smaller than half the cutout width.')
  }

  const start = (qr.size - modules) / 2
  const end = start + modules
  const data = qr.data.slice()
  for (let row = start; row < end; row++) {
    const cells = data[row]
    if (!cells) throw new RangeError('Expected a complete QR matrix.')
    data[row] = cells.slice().fill(false, start, end)
  }

  return { matrix: { ...qr, data }, offset: start + padding, side: modules - 2 * padding }
}
