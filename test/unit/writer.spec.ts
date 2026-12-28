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

  it.each([
    ['isbn', '9790123450', '9789790123458'],
    ['isbn', '080442957X', '9780804429573'],
    ['ismn', 'M345246805', '9790345246805'],
  ] as const)(
    'converts legacy %s %s to the corresponding EAN-13',
    async (format, value, digits) => {
      const expected = await writeBarcode(digits, { format: 'ean_13' })
      expect(await writeBarcode(value, { format })).toBe(expected)
      expect(await writeBarcode(digits, { format })).toBe(expected)
    },
  )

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
    ['isbn', '9790345246805'],
    ['ismn', '9780306406157'],
    ['ismn', 'M345246806'],
    ['ismn', '9790345246806'],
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
