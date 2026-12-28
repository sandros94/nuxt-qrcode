import { mount } from '@vue/test-utils'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import { BARCODE_READER_FORMATS, createDetector } from '../../../src/runtime/app/detector'
import {
  BarcodeCapture,
  BarcodeDropZone,
  BarcodeStream,
  QRcodeCapture,
  QRcodeDropZone,
  QRcodeStream,
  useBarcodeRead,
  useQRcodeRead,
  installQRcode,
} from '../../../src/runtime/vue'
import type { WritableBarcodeFormat } from '../../../src/runtime/writer'

describe('barcode reader defaults', () => {
  it('covers exactly the writable formats independently of the QR settings', () => {
    expectTypeOf<(typeof BARCODE_READER_FORMATS)[number]>().toEqualTypeOf<WritableBarcodeFormat>()
    const wrapper = mount(
      {
        setup() {
          const barcode = useBarcodeRead()
          const qr = useQRcodeRead()
          expect(new Set(barcode.formats.value)).toEqual(new Set(BARCODE_READER_FORMATS))
          expect(qr.formats.value).toEqual(['aztec'])
          barcode.availableFormats.code_128 = false
          expect(barcode.formats.value).not.toContain('code_128')
          return () => null
        },
      },
      { global: { plugins: [[installQRcode, { formats: ['aztec'] }]] } },
    )
    wrapper.unmount()
  })

  it('can use native EAN-13 for the barcode preset without widening explicit requests', async () => {
    const supported = BARCODE_READER_FORMATS.filter((format) => format !== 'isbn')
    const requests: string[][] = []
    class Native {
      static getSupportedFormats() {
        return Promise.resolve(supported)
      }
      constructor({ formats }: { formats: string[] }) {
        requests.push(formats)
      }
    }
    vi.stubGlobal('BarcodeDetector', Native)
    try {
      await createDetector(BARCODE_READER_FORMATS)
      await createDetector(['code_128'])
      expect(requests).toEqual([supported, ['code_128']])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('preserves stream slots, explicit formats and drop events', async () => {
    const stream = mount(BarcodeStream, { props: { paused: true }, slots: { default: 'Scanner' } })
    expect(stream.getComponent(QRcodeStream).props('formats')).toEqual(BARCODE_READER_FORMATS)
    expect(stream.text()).toContain('Scanner')
    const files = mount(BarcodeCapture, { props: { formats: ['ean_8'] } })
    expect(files.getComponent(QRcodeCapture).props('formats')).toEqual(['ean_8'])
    const zone = mount(BarcodeDropZone, { slots: { default: 'Choose an image' } })
    expect(zone.getComponent(QRcodeDropZone).props('formats')).toEqual(BARCODE_READER_FORMATS)
    expect(zone.text()).toContain('Choose an image')
    await zone.trigger('dragenter')
    expect(zone.emitted('dragover')).toEqual([[true]])
    stream.unmount()
    files.unmount()
    zone.unmount()
  })
})
