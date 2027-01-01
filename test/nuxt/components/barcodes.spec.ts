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
    const supported = BARCODE_READER_FORMATS.filter(
      (format) => format !== 'isbn' && format !== 'ismn',
    )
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

  it('matches publication identifiers without relabeling or dropping other selections', async () => {
    const book = { format: 'ean_13', rawValue: '9789295055124' }
    const score = { format: 'ean_13', rawValue: '9790260000438' }
    const product = { format: 'ean_13', rawValue: '4006381333931' }
    const upc = { format: 'ean_13', rawValue: '0036000291452' }
    const invalid = { format: 'ean_13', rawValue: '9789295055125' }
    const calls: string[][] = []
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static async getSupportedFormats() {
          return ['ean_13', 'upc_a']
        }
        constructor({ formats }: { formats: string[] }) {
          calls.push(formats)
        }
        async detect() {
          return [book, score, product, upc, invalid]
        }
      },
    )
    try {
      const image = new Blob()
      expect(await (await createDetector(['isbn'])).detect(image)).toEqual([book])
      expect(await (await createDetector(['ismn'])).detect(image)).toEqual([score])
      expect(await (await createDetector(['isbn', 'ismn'])).detect(image)).toEqual([book, score])
      expect(await (await createDetector(['isbn', 'upc_a'])).detect(image)).toEqual([book, upc])
      expect(await (await createDetector(['ismn', 'ean_13'])).detect(image)).toContain(product)
      expect(calls).toEqual([['ean_13'], ['ean_13'], ['ean_13'], ['ean_13', 'upc_a'], ['ean_13']])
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
