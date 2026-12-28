import { describe, expect, it, vi } from 'vitest'

import { createDetector, QRcodeReaderError } from '../../src/runtime/app/detector'
import { createReader } from '../../src/runtime/app/reader/_detector'
import { encode, QRcodeEncodeError, renderSVG } from '../../src/runtime/core'
import * as errors from '../../src/runtime/errors'
import { QRcodePngError, toPNG } from '../../src/runtime/png'
import { BarcodeWriterError, writeBarcode } from '../../src/runtime/writer'

const fallback = vi.hoisted(() => ({
  prepare: vi.fn<() => Promise<void>>(),
  detect: vi.fn<() => Promise<never[]>>(),
  purge: vi.fn<() => void>(),
}))

vi.mock('barcode-detector/pure', () => ({
  prepareZXingModule: fallback.prepare,
  purgeZXingModule: fallback.purge,
  BarcodeDetector: class {
    detect = fallback.detect
  },
}))

const writer = vi.hoisted(() => ({
  prepare: vi.fn<() => Promise<void>>(),
  write: vi.fn<() => Promise<{ svg: string; error: string }>>(),
  purge: vi.fn<() => void>(),
}))
vi.mock('zxing-wasm/writer', () => ({
  prepareZXingModule: writer.prepare,
  purgeZXingModule: writer.purge,
  writeBarcode: writer.write,
}))

const png = vi.hoisted(() => ({
  init: vi.fn<() => Promise<void>>(),
  render: vi.fn<() => Promise<Uint8Array>>(),
  free: vi.fn<() => void>(),
}))
vi.mock('#nuxt-qrcode-png-wasm', () => ({ default: 'local.wasm' }))
vi.mock('@takumi-rs/wasm', () => ({
  default: png.init,
  Renderer: class {
    render = png.render
    free = png.free
  },
}))

it('shares the same error constructors across public entries', () => {
  expect(QRcodeEncodeError).toBe(errors.QRcodeEncodeError)
  expect(QRcodePngError).toBe(errors.QRcodePngError)
  expect(QRcodeReaderError).toBe(errors.QRcodeReaderError)
  expect(BarcodeWriterError).toBe(errors.BarcodeWriterError)
})

describe('encode', () => {
  it('distinguishes capacity from invalid settings and keeps the original error', () => {
    const url = 'https://nuxt.com'

    expect(encode(url).version).toBe(2)
    expect(() => encode(url, { maxVersion: 1 })).toThrow(
      expect.objectContaining({
        name: 'QRcodeEncodeError',
        code: 'DATA_TOO_LONG',
        cause: expect.any(RangeError),
      }),
    )
    expect(() => renderSVG(url, { maxVersion: 1 })).toThrow(QRcodeEncodeError)
    expect(() => encode('1'.repeat(7090))).toThrow(QRcodeEncodeError)
    expect(() => encode(url, { border: -1 })).toThrow(
      expect.objectContaining({ name: 'RangeError' }),
    )
    expect(() => encode([256])).toThrow(expect.objectContaining({ name: 'RangeError' }))
  })

  it('rejects invalid bytes instead of truncating them or filling holes with zeros', () => {
    expect(encode([0, 255]).version).toBe(1)
    const sparse: number[] = []
    sparse.length = 1
    for (const data of [[65.9], [NaN], [Infinity], [2 ** 32], sparse]) {
      expect(() => encode(data)).toThrow(RangeError)
    }
  })

  it('passes through exceptions from caller callbacks unchanged', () => {
    const cause = new RangeError('Data too long')
    const onEncoded = () => {
      throw cause
    }

    let thrown: unknown
    try {
      encode('TEST', { onEncoded })
    } catch (error) {
      thrown = error
    }
    expect(thrown).toBe(cause)
  })
})

it('distinguishes PNG startup and rendering failures and frees each renderer', async () => {
  const svg = renderSVG('Ticket 720')
  const load = new Error('Missing binary')
  const failure = new Error('Conversion failed')
  png.init.mockRejectedValueOnce(load)
  png.render.mockRejectedValueOnce(failure).mockResolvedValueOnce(new Uint8Array([1]))

  await expect(toPNG(svg)).rejects.toMatchObject({ code: 'PNG_LOAD_FAILED', cause: load })
  await expect(toPNG(svg)).rejects.toMatchObject({ code: 'PNG_RENDER_FAILED', cause: failure })
  expect(png.free).toHaveBeenCalledTimes(1)
  await expect(toPNG(svg)).resolves.toEqual(new Uint8Array([1]))
  expect(png.free).toHaveBeenCalledTimes(2)
})

describe('createDetector', () => {
  it('returns no matches without initializing the fallback when no formats are selected', async () => {
    const before = fallback.prepare.mock.calls.length
    for (const formats of [[], ['unknown']] as const) {
      const detector = await createDetector(formats)
      await expect(detector.detect(new Blob())).resolves.toEqual([])
    }
    expect(fallback.prepare).toHaveBeenCalledTimes(before)
  })

  it('never starts fallback work for an obsolete format query or rejected frame', async () => {
    const query = Promise.withResolvers<string[]>()
    const frame = Promise.withResolvers<never[]>()
    vi.stubGlobal(
      'BarcodeDetector',
      class {
        static getSupportedFormats = vi
          .fn<() => Promise<string[]>>()
          .mockReturnValueOnce(query.promise)
          .mockResolvedValue(['qr_code'])
        detect = () => frame.promise
      },
    )
    try {
      const discovery = new AbortController()
      const obsolete = createReader(['qr_code'], discovery.signal)
      discovery.abort()
      query.resolve([])
      await obsolete
      const scanner = new AbortController()
      const reader = await createReader(['qr_code'], scanner.signal)
      const result = reader.detect(new Blob())
      scanner.abort()
      frame.reject(new TypeError('Unsupported image'))
      await expect(result).resolves.toEqual([])
      expect(fallback.prepare).not.toHaveBeenCalled()
      expect(fallback.detect).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('distinguishes failed initialization from rejected images and empty matches', async () => {
    const load = new Error('Missing binary')
    fallback.prepare.mockRejectedValueOnce(load)

    await expect(createDetector()).rejects.toMatchObject({
      name: 'QRcodeReaderError',
      code: 'DETECTOR_LOAD_FAILED',
      cause: load,
    })

    expect(fallback.purge).toHaveBeenCalledOnce()
    const image = new Blob()
    const failure = new Error('Bad frame')
    const detector = await createDetector()
    fallback.detect.mockResolvedValueOnce([]).mockRejectedValueOnce(failure)

    await expect(detector.detect(image)).resolves.toEqual([])
    const detection = detector.detect(image)
    await expect(detection).rejects.toBeInstanceOf(QRcodeReaderError)
    await expect(detection).rejects.toMatchObject({ code: 'DETECTION_FAILED', cause: failure })
  })
})

describe('writeBarcode', () => {
  it('distinguishes loading failures from writing failures on retry', async () => {
    const load = new Error('Missing writer')
    writer.prepare.mockRejectedValueOnce(load)
    const cause = new Error('No memory')
    writer.write.mockRejectedValueOnce(cause).mockResolvedValueOnce({ svg: '', error: '' })
    const options = { format: 'isbn' } as const

    await expect(writeBarcode('0306406152', options)).rejects.toMatchObject({
      name: 'BarcodeWriterError',
      code: 'WRITER_LOAD_FAILED',
      cause: load,
    })
    await expect(writeBarcode('0306406152', options)).rejects.toMatchObject({
      code: 'WRITE_FAILED',
      cause,
    })
    await expect(writeBarcode('0306406152', options)).rejects.toBeInstanceOf(BarcodeWriterError)
    await expect(writeBarcode('123', options)).rejects.toBeInstanceOf(RangeError)
    expect(writer.purge).toHaveBeenCalledOnce()
    expect(writer.prepare).toHaveBeenCalledTimes(2)
  })
})
