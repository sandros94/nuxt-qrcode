import type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'

import { encode, type EncodeOptions } from '../encode'
import { placeInset, type QRcodeInset } from '../inset'
import { mergeStyle, resolveParts, resolveVariants } from '../style'
import { renderCircleCenter, renderCircleRing } from './_internal/circle'
import { renderDefaultCenter, renderDefaultPixels, renderDefaultRing } from './_internal/default'
import { renderDotPixels } from './_internal/dots'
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
  rounded: { pixels: renderRoundedPixels, ring: renderRoundedRing, center: renderRoundedCenter },
  pixelated: {
    pixels: renderPixelatedPixels,
    ring: renderPixelatedRing,
    center: renderPixelatedCenter,
  },
  circle: { pixels: renderDotPixels, ring: renderCircleRing, center: renderCircleCenter },
} satisfies Record<SVGMarkerVariant, Renderer>

export const SVG_VARIANTS = ['default', 'dots', 'rounded', 'pixelated', 'circle'] as const
export type SVGVariant = (typeof SVG_VARIANTS)[number]

export type SVGMarkerVariant = Exclude<SVGVariant, 'dots'>
export const SVG_MARKER_VARIANTS: readonly SVGMarkerVariant[] = SVG_VARIANTS.filter(
  (name) => name !== 'dots',
)

export interface SVGParts<T, Marker = T> {
  pixel?: T
  marker?: Marker
  inner?: Marker
}

export interface SVGStyle {
  foreground?: string
  background?: string
  invert?: boolean
  pixelPadding?: number
  /** The dots preset keeps the three finder rings and centers solid. */
  variant?: SVGVariant | SVGParts<SVGVariant, SVGMarkerVariant>
  radius?: number | SVGParts<number>
}

export interface SVGTemplate extends SVGStyle {
  /** Set to false to disable an inherited inset, including the cutout. */
  inset?: QRcodeInset | false
  /** Return trusted SVG markup inside the viewBox. Never interpolate untrusted strings. */
  render?: (context: SVGTemplateContext) => string
}

export interface SVGTemplateContext {
  /** Generated SVG without its outer svg element. */
  body: string
  /** Width and height in modules, including the border. One module is one viewBox unit. */
  size: number
  qr: QrCodeGenerateResult
}

/** Appearance options for a matrix that has already been encoded. */
export interface RenderSVGOptions extends SVGStyle {
  /** Set to false to disable an inherited inset, including the cutout. */
  inset?: QRcodeInset | false
  template?: SVGTemplate
}

/** Encoding and styling options that can be serialized in Nuxt config. */
export interface QRcodeSettings extends SVGStyle, Omit<EncodeOptions, 'onEncoded'> {}

export interface QRcodeOptions extends RenderSVGOptions, EncodeOptions {}

/** Define a reusable appearance independently of the payload and encoding policy. */
/* @__NO_SIDE_EFFECTS__ */
export function defineTemplate<const T extends SVGTemplate>(
  options: T & Record<Exclude<keyof T, keyof SVGTemplate>, never>,
): T {
  return options
}

/** Encode text or bytes and render the resulting SVG. */
export function renderSVG(data: QrCodeGenerateData, options?: QRcodeOptions): string
/** Restyle an existing matrix without changing its encoding or quiet zone. */
export function renderSVG(
  qr: QrCodeGenerateResult,
  options?: RenderSVGOptions & { [K in keyof EncodeOptions]?: never },
): string
export function renderSVG(
  input: QrCodeGenerateData | QrCodeGenerateResult,
  options: QRcodeOptions = {},
): string {
  const qr = typeof input === 'object' && 'data' in input ? input : encode(input, options)
  const { size, body } = renderSVGParts(qr, options)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${body}</svg>`
}

export function renderSVGParts(
  qr: QrCodeGenerateResult,
  options: RenderSVGOptions,
): SVGTemplateContext & { inset?: { offset: number; side: number } } {
  const { size } = qr
  const border = matrixBorder(qr)

  const {
    foreground = 'black',
    background = 'white',
    invert,
    pixelPadding = 0.1,
    radius,
    variant,
    inset: logo,
  } = mergeStyle(options, options.template)

  // SVG paints modules over the background. Transparent paint cannot cut holes in it.
  const ink = invert ? background : foreground
  if (/^(?:transparent|none|#[\da-f]{3}0|#[\da-f]{6}00)$/i.test(ink.trim())) {
    const setting = invert ? 'background (invert is enabled)' : 'foreground'
    throw new RangeError(`The QR modules are invisible. Choose a visible color for ${setting}.`)
  }

  const far = qr.size - border - MARKER_SIZE
  const origins = [
    { x: border, y: border },
    { x: far, y: border },
    { x: border, y: far },
  ]

  const variants = resolveVariants(variant)
  const radii = resolveParts(radius, 0.5)
  const style = {
    pixelPadding,
    color: escapeAttribute(ink),
  }

  let body = `<rect fill="${escapeAttribute(invert ? foreground : background)}" width="${size}" height="${size}"/>`

  const placement = logo ? placeInset(qr, logo) : undefined
  const pixels = variants.pixel === 'dots' ? renderDotPixels : getRenderer(variants.pixel).pixels
  body += pixels(placement?.matrix ?? qr, {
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

  for (const origin of origins) {
    body += ring(origin, ringStyle)
    body += center({ x: origin.x + CENTER_OFFSET, y: origin.y + CENTER_OFFSET }, centerStyle)
  }

  if (placement && logo) body += renderInset(logo, placement)

  return {
    body: options.template?.render?.({ body, size, qr }) ?? body,
    size,
    qr,
    inset: placement && { offset: placement.offset, side: placement.side },
  }
}

/** Explicit options take precedence over template styles and app defaults. */
export function withQRcodeDefaults(
  options: QRcodeOptions,
  defaults?: QRcodeOptions,
): QRcodeOptions {
  if (!defaults) return options

  const template = options.template ?? defaults.template
  if (!template) return mergeStyle(options, defaults)

  // A structurally compatible preset can contain encoding options or callbacks.
  const { foreground, background, invert, pixelPadding, radius, variant, inset } = template
  const appearance = { foreground, background, invert, pixelPadding, radius, variant, inset }

  return mergeStyle(options, mergeStyle<QRcodeOptions>(appearance, defaults))
}

interface Renderer {
  pixels: (qr: QrCodeGenerateResult, options: PixelOptions) => string
  ring: (origin: Point, options: MarkerOptions) => string
  center: (origin: Point, options: MarkerOptions) => string
}

function getRenderer(variant: SVGMarkerVariant): Renderer {
  return Object.hasOwn(RENDERERS, variant) ? RENDERERS[variant] : RENDERERS.default
}

function matrixBorder({ size, version, data }: QrCodeGenerateResult): number {
  const border = (size - (17 + 4 * version)) / 2
  if (
    !Number.isInteger(version) ||
    version < 1 ||
    version > 40 ||
    !Number.isInteger(size) ||
    size !== data.length ||
    !Number.isInteger(border) ||
    border < 0 ||
    border > 255
  ) {
    throw new RangeError('Use a QR matrix with the size, version and border returned by encode().')
  }
  return border
}

function renderInset(
  inset: QRcodeInset,
  { offset, side }: { offset: number; side: number },
): string {
  const bounds = `x="${offset}" y="${offset}" width="${side}" height="${side}"`
  if (inset.image !== undefined) {
    if (inset.render !== undefined)
      throw new TypeError('Choose either inset.image or inset.render.')
    return `<image ${bounds} href="${imageHref(inset.image)}"/>`
  }
  if (inset.render === undefined) return ''

  const markup = inset.render({ size: side })
  if (typeof markup !== 'string') throw new TypeError('Return an SVG string from inset.render.')
  return `<svg ${bounds} overflow="hidden">${markup}</svg>`
}

function imageHref(href: string): string {
  const allowed = /^(?:https?:\/\/|data:image\/(?:png|jpeg|webp|svg\+xml);base64,)/i
  if (
    typeof href !== 'string' ||
    !href ||
    /[<>\p{Cc}]/u.test(href) ||
    href.trim() !== href ||
    (/^[^/?#]*:/.test(href) && !allowed.test(href))
  ) {
    throw new TypeError('Use an image path, an HTTP(S) URL or a base64 image data URL.')
  }
  return escapeAttribute(href)
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}
