import {
  encode as encodeMatrix,
  type QrCodeGenerateData,
  type QrCodeGenerateOptions,
  type QrCodeGenerateResult,
} from 'uqr'

import { QRcodeEncodeError } from '../errors'

export interface EncodeOptions extends Omit<QrCodeGenerateOptions, 'invert'> {
  /** Minimum error correction level. Set `boostEcc: false` to use this level exactly. Defaults to `M`. */
  ecc?: NonNullable<QrCodeGenerateOptions['ecc']>
  /** Use the strongest correction that fits without increasing the QR version. Defaults to true. */
  boostEcc?: boolean
  /** Clear margin on each side, in modules. Defaults to 4. */
  border?: number
}

/**
 * Encode dark modules as true, with a four-module quiet zone by default.
 * @throws {QRcodeEncodeError} If the payload does not fit.
 * @throws {RangeError} If a setting or byte is out of range.
 */
export function encode(
  data: QrCodeGenerateData,
  options: EncodeOptions = {},
): QrCodeGenerateResult {
  const {
    border = 4,
    minVersion = 1,
    maxVersion = 40,
    maskPattern = -1,
    ecc = 'M',
    boostEcc = true,
    onEncoded,
  } = options
  if (!Number.isInteger(border) || border < 0 || border > 255) {
    throw new RangeError('Set border to a whole number between 0 and 255 modules.')
  }
  if (
    !Number.isInteger(minVersion) ||
    !Number.isInteger(maxVersion) ||
    minVersion < 1 ||
    minVersion > maxVersion ||
    maxVersion > 40
  ) {
    throw new RangeError('Set integer versions with 1 <= minVersion <= maxVersion <= 40.')
  }
  if (!Number.isInteger(maskPattern) || maskPattern < -1 || maskPattern > 7) {
    throw new RangeError('Use maskPattern -1 for automatic selection or an integer from 0 to 7.')
  }
  if (data.length > 7089) throw new QRcodeEncodeError()

  if (typeof data !== 'string') {
    for (const byte of data) {
      if (!Number.isInteger(byte) || byte < 0 || byte > 255) {
        throw new RangeError('Use integer bytes from 0 to 255.')
      }
    }
  }

  let matrix: QrCodeGenerateResult
  try {
    matrix = encodeMatrix(data, { border, minVersion, maxVersion, maskPattern, ecc, boostEcc })
  } catch (cause) {
    // uqr also throws RangeError for invalid bytes, without a separate error code.
    if (cause instanceof RangeError && cause.message === 'Data too long') {
      throw new QRcodeEncodeError({ cause })
    }
    throw cause
  }

  onEncoded?.(matrix)
  return matrix
}
