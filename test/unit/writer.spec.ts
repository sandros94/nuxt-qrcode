import { describe, expect, it } from 'vitest'

import { writeBarcode } from '../../src/runtime/writer'

describe('barcode writer', () => {
  it.each([
    ['isbn', '0306406152'],
    ['isbn', '9780306406157'],
    ['ean_13', '4006381333931'],
    ['ean_8', '96385074'],
    ['upc_a', '036000291452'],
    ['upc_e', '04252614'],
    ['code_128', 'Ticket 720'],
  ] as const)('renders %s %s as a standalone SVG', async (format, value) => {
    const svg = await writeBarcode(value, { format })
    expect(svg).toMatch(/^<svg .*<path .*<text .*<\/svg>$/s)
    expect(svg).not.toContain('DOCTYPE')
  })

  it('converts an ISBN-10 to the matching Bookland barcode', async () => {
    const options = { format: 'isbn' } as const
    expect(await writeBarcode('0306406152', options)).toBe(
      await writeBarcode('9780306406157', options),
    )
  })

  it('escapes label text and can omit the label', async () => {
    const value = 'a<&>b'
    expect(await writeBarcode(value, { format: 'code_128' })).toContain('a&lt;&amp;&gt;b')
    expect(await writeBarcode(value, { format: 'code_128', showText: false })).not.toContain(
      '<text',
    )
  })

  it.each([
    ['ean_13', '123'],
    ['ean_13', '4006381333932'],
    ['ean_8', '1234567'],
    ['isbn', '0306406153'],
    ['isbn', '4006381333931'],
    ['isbn', '0-306-40615-2'],
    ['upc_e', '24252614'],
    ['upc_a', ' 36000291452'],
    ['code_128', ''],
    ['code_128', '漢字'],
  ] as const)('rejects invalid %s input %s instead of changing it', async (format, value) => {
    await expect(writeBarcode(value, { format })).rejects.toThrow(RangeError)
  })

  it('rejects invalid formats and excessive rasterization scales', async () => {
    // @ts-expect-error QR generation belongs to the synchronous core.
    await expect(writeBarcode('Hi', { format: 'qr_code' })).rejects.toThrow(RangeError)
    await expect(writeBarcode('Hi', { format: 'code_128', scale: 999 })).rejects.toThrow(RangeError)
  })
})
