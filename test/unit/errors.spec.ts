import { describe, expect, it } from 'vitest'

import { encode, QrcodeEncodeError, renderSVG } from '../../src/runtime/core'
import * as errors from '../../src/runtime/errors'

it('shares the same error constructors across public entries', () => {
  expect(QrcodeEncodeError).toBe(errors.QrcodeEncodeError)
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
