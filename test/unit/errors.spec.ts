import { describe, expect, it, vi } from 'vitest'

import { createDetector, QrcodeReaderError } from '../../src/runtime/app/detector'
import { encode, QrcodeEncodeError, renderSVG } from '../../src/runtime/core'
import * as errors from '../../src/runtime/errors'

const fallback = vi.hoisted(() => ({
  prepare: vi.fn<() => Promise<void>>(),
  detect: vi.fn<() => Promise<never[]>>(),
}))

vi.mock('barcode-detector/pure', () => ({
  prepareZXingModule: fallback.prepare,
  purgeZXingModule: () => {},
  BarcodeDetector: class {
    detect = fallback.detect
  },
}))

it('shares the same error constructors across public entries', () => {
  expect(QrcodeEncodeError).toBe(errors.QrcodeEncodeError)
  expect(QrcodeReaderError).toBe(errors.QrcodeReaderError)
})

describe('encode', () => {
  it('distinguishes capacity from invalid settings and keeps the original error', () => {
    const url = 'https://nuxt.com'

    expect(encode(url).version).toBe(2)
    expect(() => encode(url, { maxVersion: 1 })).toThrow(
      expect.objectContaining({
        name: 'QrcodeEncodeError',
        code: 'DATA_TOO_LONG',
        cause: expect.any(RangeError),
      }),
    )
    expect(() => renderSVG(url, { maxVersion: 1 })).toThrow(QrcodeEncodeError)
    expect(() => encode('1'.repeat(7090))).toThrow(QrcodeEncodeError)
    expect(() => encode(url, { border: -1 })).toThrow(
      expect.objectContaining({ name: 'RangeError' }),
    )
    expect(() => encode([256])).toThrow(expect.objectContaining({ name: 'RangeError' }))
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

describe('createDetector', () => {
  it('distinguishes failed initialization from rejected images and empty matches', async () => {
    const load = new Error('Missing binary')
    fallback.prepare.mockRejectedValueOnce(load)

    await expect(createDetector()).rejects.toMatchObject({
      name: 'QrcodeReaderError',
      code: 'DETECTOR_LOAD_FAILED',
      cause: load,
    })

    const image = new Blob()
    const failure = new Error('Bad frame')
    const detector = await createDetector()
    fallback.detect.mockResolvedValueOnce([]).mockRejectedValueOnce(failure)

    await expect(detector.detect(image)).resolves.toEqual([])
    const detection = detector.detect(image)
    await expect(detection).rejects.toBeInstanceOf(QrcodeReaderError)
    await expect(detection).rejects.toMatchObject({ code: 'DETECTION_FAILED', cause: failure })
  })
})
