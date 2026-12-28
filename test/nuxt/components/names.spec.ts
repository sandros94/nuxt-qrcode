import { describe, expect, it } from 'vitest'

import {
  QRcode,
  Qrcode,
  QRcodeCapture,
  QrcodeCapture,
  QRcodeDropZone,
  QrcodeDropZone,
  QRcodeStream,
  QrcodeStream,
} from '#components'
import { useQRcode, useQrcode, useQRcodeRead, useQrcodeRead } from '#imports'

describe('Nuxt 0.4 aliases', () => {
  it('resolves both spellings to the same components and composables', () => {
    expect(Qrcode).toBe(QRcode)
    expect(QrcodeCapture).toBe(QRcodeCapture)
    expect(QrcodeDropZone).toBe(QRcodeDropZone)
    expect(QrcodeStream).toBe(QRcodeStream)
    expect(useQrcode).toBe(useQRcode)
    expect(useQrcodeRead).toBe(useQRcodeRead)
  })
})
