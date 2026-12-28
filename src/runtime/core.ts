export { toDataURL } from './core/base64'
export { encode, type EncodeOptions } from './core/encode'
export { QRcodeEncodeError } from './errors'
export type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
export { defineTemplate, renderSVG, SVG_VARIANTS } from './core/svg/render'
export type {
  QRcodeOptions,
  QRcodeSettings,
  RenderSVGOptions,
  SVGParts,
  SVGStyle,
  SVGTemplate,
  SVGTemplateContext,
  SVGVariant,
} from './core/svg/render'
