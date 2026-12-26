export { toDataURL } from './core/base64'
export { encode, type EncodeOptions } from './core/encode'
export { QrcodeEncodeError } from './errors'
export type { QrCodeGenerateData, QrCodeGenerateResult } from 'uqr'
export { defineTemplate, renderSVG, SVG_VARIANTS } from './core/svg/render'
export type {
  QrcodeOptions,
  QrcodeSettings,
  RenderSVGOptions,
  SVGParts,
  SVGStyle,
  SVGTemplate,
  SVGTemplateContext,
  SVGVariant,
} from './core/svg/render'
