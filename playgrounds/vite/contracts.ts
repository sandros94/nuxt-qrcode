import {
  defineTemplate,
  encode,
  type QRcodeInsetContext,
  renderSVG,
  toDataURL,
} from 'nuxt-qrcode/core'
import type { QRcodeReaderError } from 'nuxt-qrcode/errors'
import { toPNG, type ToPNGOptions } from 'nuxt-qrcode/png'
import type { QRcode, QRcodeStream, DetectedBarcode, QRcodeReaderErrorCode } from 'nuxt-qrcode/vue'

type CodeProps = InstanceType<typeof QRcode>['$props']
type StreamProps = InstanceType<typeof QRcodeStream>['$props']

export const code: CodeProps = { value: 'Ticket', template: defineTemplate({ variant: 'circle' }) }
export const stream: StreamProps = {
  'formats': ['qr_code', 'isbn', 'ismn'],
  'scanArea': 'preview',
  'scanInterval': 100,
  'constraints': { facingMode: 'environment', zoom: true, focusMode: 'continuous' },
  'onCamera-settings'({ capabilities, settings }) {
    return settings.focusDistance ?? capabilities.focusDistance?.min
  },
  'onError'(error) {
    const failure: QRcodeReaderError = error
    return failure.code satisfies QRcodeReaderErrorCode
  },
  'onDetect'(codes) {
    const detected: DetectedBarcode[] = codes
    return detected.map((item) => item.rawValue)
  },
}

const matrix = encode('Ticket', { ecc: 'H' })
const style = defineTemplate({ foreground: '#142756', variant: 'rounded' })
export const image = toDataURL(renderSVG(matrix, { template: style }))

const print = { width: 512, background: '#ffffff' } satisfies ToPNGOptions
export const bytes: Promise<Uint8Array<ArrayBuffer>> = toPNG(renderSVG(matrix), print)
// @ts-expect-error Convert the rendered SVG, not the encoding matrix.
void toPNG(matrix)
// @ts-expect-error The conversion always produces a square PNG.
void toPNG(renderSVG(matrix), { width: 512, height: 128 })

renderSVG(matrix, { inset: { image: '/logo.svg' } })
type InsetSlot = NonNullable<InstanceType<typeof QRcode>['$slots']['inset']>
export const insetSlot: InsetSlot = (props) => {
  const { size }: QRcodeInsetContext = props
  size satisfies number
  return []
}
const badge = defineTemplate({ inset: { render: ({ size }) => `<circle r="${size / 2}"/>` } })
renderSVG(matrix, { template: badge })
renderSVG(matrix, { template: badge, inset: false })
export const withoutLogo: CodeProps = { value: 'Ticket', template: badge, inset: false }
// @ts-expect-error Use an object to request a cutout, not true.
renderSVG(matrix, { inset: true })
// @ts-expect-error An inset has at most one source.
renderSVG(matrix, { inset: { ...badge.inset, image: '/logo.svg' } })
// @ts-expect-error Raw SVG must come from a trusted callback.
renderSVG(matrix, { inset: { render: '<circle/>' } })
// @ts-expect-error The input must be an SVG string.
toDataURL(new Uint8Array())
// @ts-expect-error SVG coordinates are always in modules.
renderSVG(matrix, { pixelSize: 20 })
// @ts-expect-error Templates cannot set the output scale.
defineTemplate({ ...style, scale: 2 })
// @ts-expect-error Dots are not supported on finder rings.
renderSVG(matrix, { variant: { marker: 'dots' } })
// @ts-expect-error Dots are not supported on finder centers.
renderSVG(matrix, { variant: { inner: 'dots' } })
// @ts-expect-error Templates cannot change encoding.
export const invalidPreset = defineTemplate({ variant: 'rounded', ecc: 'H' })
// @ts-expect-error A valid key must not hide a misspelling.
export const misspelled = defineTemplate({ foreground: 'red', backgruond: 'white' })
// @ts-expect-error The quiet zone is already part of the matrix.
renderSVG(matrix, { border: 1 })
// @ts-expect-error A QR payload must be text or bytes.
export const invalidCode: CodeProps = { value: false }
// @ts-expect-error Only known barcode formats can be selected.
export const invalidStream: StreamProps = { formats: ['typo'] }
// @ts-expect-error Only built-in variants can be selected by name.
export const invalidTemplate = defineTemplate({ variant: 'typo' })
