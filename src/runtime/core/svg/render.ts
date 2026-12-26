import type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'

import { encode, type EncodeOptions } from '../encode'
import { renderCircleCenter, renderCircleRing } from './_internal/circle'
import { renderDefaultCenter, renderDefaultPixels, renderDefaultRing } from './_internal/default'
import { renderDotCenter, renderDotPixels, renderDotRing } from './_internal/dots'
import {
  CENTER_OFFSET,
  MARKER_SIZE,
  type MarkerOptions,
  type PixelOptions,
  type Point,
} from './_internal/geometry'
import {
  renderPixelatedCenter,
  renderPixelatedPixels,
  renderPixelatedRing,
} from './_internal/pixelated'
import { renderRoundedCenter, renderRoundedPixels, renderRoundedRing } from './_internal/rounded'

const RENDERERS = {
  default: { pixels: renderDefaultPixels, ring: renderDefaultRing, center: renderDefaultCenter },
  dots: { pixels: renderDotPixels, ring: renderDotRing, center: renderDotCenter },
  rounded: { pixels: renderRoundedPixels, ring: renderRoundedRing, center: renderRoundedCenter },
  pixelated: {
    pixels: renderPixelatedPixels,
    ring: renderPixelatedRing,
    center: renderPixelatedCenter,
  },
  circle: { pixels: renderDotPixels, ring: renderCircleRing, center: renderCircleCenter },
} satisfies Record<SVGVariant, Renderer>

export const SVG_VARIANTS = ['default', 'dots', 'rounded', 'pixelated', 'circle'] as const
export type SVGVariant = (typeof SVG_VARIANTS)[number]

export interface SVGParts<T> {
  pixel?: T
  marker?: T
  inner?: T
}

export interface SVGStyle {
  foreground?: string
  background?: string
  invert?: boolean
  /** Size of one module in SVG viewBox units. Defaults to 20. */
  pixelSize?: number
  pixelPadding?: number
  variant?: SVGVariant | SVGParts<SVGVariant>
  radius?: number | SVGParts<number>
}

export interface SVGTemplate extends SVGStyle {
  /** Return trusted SVG markup inside the viewBox. Never interpolate untrusted strings. */
  render?: (context: SVGTemplateContext) => string
}

export interface SVGTemplateContext {
  /** Generated SVG without its outer svg element. */
  body: string
  /** Width and height in viewBox units. */
  size: number
  qr: QrCodeGenerateResult
}

/** Appearance options for a matrix that has already been encoded. */
export interface RenderSVGOptions extends SVGStyle {
  template?: SVGTemplate
}

/** Encoding and styling options that can be serialized in Nuxt config. */
export interface QrcodeSettings extends SVGStyle, Omit<EncodeOptions, 'onEncoded'> {}

export interface QrcodeOptions extends RenderSVGOptions, EncodeOptions {}

/** Define a reusable appearance independently of the payload and encoding policy. */
/* @__NO_SIDE_EFFECTS__ */
export function defineTemplate<const T extends SVGTemplate>(
  options: T & Record<Exclude<keyof T, keyof SVGTemplate>, never>,
): T {
  return options
}

/** Encode text or bytes and render the resulting SVG. */
export function renderSVG(data: QrCodeGenerateData, options?: QrcodeOptions): string
/** Restyle an existing matrix without changing its encoding or quiet zone. */
export function renderSVG(
  qr: QrCodeGenerateResult,
  options?: RenderSVGOptions & { [K in keyof EncodeOptions]?: never },
): string
export function renderSVG(
  input: QrCodeGenerateData | QrCodeGenerateResult,
  options: QrcodeOptions = {},
): string {
  const qr = typeof input === 'object' && 'data' in input ? input : encode(input, options)
  const { size, body } = renderSVGParts(qr, options)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${body}</svg>`
}

export function renderSVGParts(
  qr: QrCodeGenerateResult,
  options: RenderSVGOptions,
): SVGTemplateContext {
  const {
    foreground = 'black',
    background = 'white',
    invert,
    pixelSize = 20,
    pixelPadding = 0.1,
    radius,
    variant,
  } = mergeStyle(options, options.template)

  const size = qr.size * pixelSize

  if (size <= 0 || !Number.isFinite(size) || !Number.isFinite(pixelSize)) {
    throw new RangeError('Set pixelSize to a positive finite number.')
  }

  const border = (qr.size - (17 + 4 * qr.version)) / 2
  const far = qr.size - border - MARKER_SIZE
  const origins = [
    { x: border, y: border },
    { x: far, y: border },
    { x: border, y: far },
  ]

  const variants = resolveParts(variant, 'default')
  const radii = resolveParts(radius, 0.5)
  const style = {
    pixelSize,
    pixelPadding,
    color: escapeAttribute(invert ? background : foreground),
  }

  let body = `<rect fill="${escapeAttribute(invert ? foreground : background)}" width="${size}" height="${size}"/>`

  body += getRenderer(variants.pixel).pixels(qr, {
    ...style,
    border,
    radius: radii.pixel,
    isMarker: (row, column) =>
      origins.some(
        ({ x, y }) => row >= y && row < y + MARKER_SIZE && column >= x && column < x + MARKER_SIZE,
      ),
  })

  const { ring } = getRenderer(variants.marker)
  const { center } = getRenderer(variants.inner)
  const ringStyle = { ...style, radius: radii.marker }
  const centerStyle = { ...style, radius: radii.inner }
  const inset = CENTER_OFFSET * pixelSize

  for (const origin of origins) {
    const x = origin.x * pixelSize
    const y = origin.y * pixelSize
    body += ring({ x, y }, ringStyle)
    body += center({ x: x + inset, y: y + inset }, centerStyle)
  }

  return { body: options.template?.render?.({ body, size, qr }) ?? body, size, qr }
}

/** Explicit options take precedence over template styles and app defaults. */
export function withQrcodeDefaults(
  options: QrcodeOptions,
  defaults?: QrcodeSettings,
): QrcodeOptions {
  if (!defaults) return options

  return mergeStyle(options, mergeStyle(options.template ?? {}, defaults))
}

interface Renderer {
  pixels: (qr: QrCodeGenerateResult, options: PixelOptions) => string
  ring: (origin: Point, options: MarkerOptions) => string
  center: (origin: Point, options: MarkerOptions) => string
}

function getRenderer(variant: SVGVariant): Renderer {
  return Object.hasOwn(RENDERERS, variant) ? RENDERERS[variant] : RENDERERS.default
}

function resolveParts<T extends SVGVariant | number>(
  setting: T | SVGParts<T> | undefined,
  fallback: T,
): Required<SVGParts<T>> {
  if (typeof setting === 'string' || typeof setting === 'number') {
    return { pixel: setting, marker: setting, inner: setting }
  }

  const marker = setting?.marker ?? fallback

  return { pixel: setting?.pixel ?? fallback, marker, inner: setting?.inner ?? marker }
}

function mergeStyle(options: QrcodeOptions, defaults?: QrcodeSettings): QrcodeOptions {
  if (!defaults) return options

  const resolved = {
    ...defaults,
    ...Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined)),
  }

  if (typeof defaults.variant === 'object' && typeof options.variant === 'object') {
    resolved.variant = { ...defaults.variant, ...options.variant }
  }

  if (typeof defaults.radius === 'object' && typeof options.radius === 'object') {
    resolved.radius = { ...defaults.radius, ...options.radius }
  }

  return resolved
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}
