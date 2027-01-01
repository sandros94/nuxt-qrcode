export { toDataURL } from './core/base64'
export { encode, type EncodeOptions } from './core/encode'
export type { QRcodeInset, QRcodeInsetContext } from './core/inset'
export { QRcodeEncodeError } from './errors'
export type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
export { defineTemplate, renderSVG, SVG_MARKER_VARIANTS, SVG_VARIANTS } from './core/svg/render'
export type {
  QRcodeOptions,
  QRcodeSettings,
  RenderSVGOptions,
  SVGMarkerVariant,
  SVGParts,
  SVGStyle,
  SVGTemplate,
  SVGTemplateContext,
  SVGVariant,
} from './core/svg/render'
