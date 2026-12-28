import * as v from 'valibot'

import { SVG_MARKER_VARIANTS, SVG_VARIANTS, type QRcodeSettings } from '#qrcode/core'

export const DEFAULT_PAYLOAD = 'https://nuxt.com'
export const MAX_IMAGE_URL = 4096

const color = v.pipe(
  v.string(),
  v.regex(/^[0-9a-f]{6}$/i),
  v.transform((value) => `#${value}`),
)
const shape = v.picklist(SVG_VARIANTS)
const boolean = v.pipe(
  v.picklist(['true', 'false']),
  v.transform((value) => value === 'true'),
)
const fraction = v.pipe(v.string(), v.regex(/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/), v.toNumber())
const version = integer(1, 40)
const design = v.partial(
  v.strictObject({
    foreground: color,
    background: color,
    invert: boolean,
    variant: shape,
    pixel: shape,
    marker: v.picklist(SVG_MARKER_VARIANTS),
    inner: v.picklist(SVG_MARKER_VARIANTS),
    radius: fraction,
    pixelRadius: fraction,
    markerRadius: fraction,
    innerRadius: fraction,
    pixelPadding: fraction,
    border: integer(0, 16),
    ecc: v.picklist(['L', 'M', 'Q', 'H']),
    minVersion: version,
    maxVersion: version,
    maskPattern: integer(-1, 7),
    boostEcc: boolean,
  }),
)

export function parseDesign(query: Record<string, unknown>): QRcodeSettings {
  const parsed = v.safeParse(design, query)
  if (!parsed.success) throw new RangeError('Invalid QR design parameter.')

  const { pixel, marker, inner, pixelRadius, markerRadius, innerRadius, ...settings } =
    parsed.output
  const result: QRcodeSettings = settings

  if ((result.minVersion ?? 1) > (result.maxVersion ?? 40)) {
    throw new RangeError('The minimum version exceeds the maximum version.')
  }

  if (pixel || marker || inner) {
    if (result.variant)
      throw new RangeError('Choose either a single variant or individual variants.')
    result.variant = { pixel, marker, inner }
  }

  if (pixelRadius !== undefined || markerRadius !== undefined || innerRadius !== undefined) {
    if (result.radius !== undefined)
      throw new RangeError('Choose either one radius or individual radii.')
    result.radius = { pixel: pixelRadius, marker: markerRadius, inner: innerRadius }
  }

  return result
}

export function designQuery(settings: QRcodeSettings): Record<string, string> {
  const { foreground, background, variant, radius, ...options } = settings
  const fields = {
    ...options,
    foreground: foreground?.slice(1),
    background: background?.slice(1),
    ...(typeof variant === 'object' ? variant : { variant }),
    ...(typeof radius === 'object'
      ? { pixelRadius: radius.pixel, markerRadius: radius.marker, innerRadius: radius.inner }
      : { radius }),
  }

  return Object.fromEntries(
    Object.entries(fields)
      .filter(([key, value]) => Object.hasOwn(design.entries, key) && value !== undefined)
      .map(([key, value]) => [key, String(value)]),
  )
}

export function designHash(value: string): string {
  return `#value=${encodeURIComponent(value)}`
}

export function readPayload(hash: string): string | undefined {
  if (!hash.startsWith('#value=')) return undefined
  return decodeURIComponent(hash.slice('#value='.length))
}

export function publicImageURL(value: string, settings: QRcodeSettings): string {
  const query = new URLSearchParams({ ...designQuery(settings), value })
  query.sort()
  const url = `/api/v1/qr.svg?${query}`
  if (!value || url.length > MAX_IMAGE_URL)
    throw new RangeError('Enter shorter, nonempty content for a public image.')

  return url
}

function integer(min: number, max: number) {
  return v.pipe(
    v.string(),
    v.regex(/^-?\d+$/),
    v.toNumber(),
    v.integer(),
    v.minValue(min),
    v.maxValue(max),
  )
}
