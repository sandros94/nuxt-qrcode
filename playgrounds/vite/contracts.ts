import { defineTemplate, encode, renderSVG, toDataURL } from 'nuxt-qrcode/core'
import type { QrcodeReaderError } from 'nuxt-qrcode/errors'
import type { Qrcode, QrcodeStream, DetectedBarcode, QrcodeReaderErrorCode } from 'nuxt-qrcode/vue'

type CodeProps = InstanceType<typeof Qrcode>['$props']
type StreamProps = InstanceType<typeof QrcodeStream>['$props']

export const code: CodeProps = { value: 'Ticket', template: defineTemplate({ variant: 'circle' }) }
export const stream: StreamProps = {
  formats: ['qr_code'],
  onError(error) {
    const failure: QrcodeReaderError = error
    return failure.code satisfies QrcodeReaderErrorCode
  },
  onDetect(codes) {
    const detected: DetectedBarcode[] = codes
    return detected.map((item) => item.rawValue)
  },
}

const matrix = encode('Ticket', { ecc: 'H' })
const style = defineTemplate({ foreground: '#142756', variant: 'rounded' })
export const image = toDataURL(renderSVG(matrix, { template: style }))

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
