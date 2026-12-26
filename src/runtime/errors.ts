/** The payload exceeds the capacity of the selected QR versions and correction level. */
export class QrcodeEncodeError extends RangeError {
  readonly code = 'DATA_TOO_LONG'

  constructor(options?: ErrorOptions) {
    super('Data too long for this QR code. Shorten it or allow a larger version.', options)
    this.name = 'QrcodeEncodeError'
  }
}
