/** The payload exceeds the capacity of the selected QR versions and correction level. */
export class QrcodeEncodeError extends RangeError {
  readonly code = 'DATA_TOO_LONG'

  constructor(options?: ErrorOptions) {
    super('Data too long for this QR code. Shorten it or allow a larger version.', options)
    this.name = 'QrcodeEncodeError'
  }
}

const readerMessages = {
  INSECURE_CONTEXT: 'Use HTTPS or localhost to access the camera.',
  CAMERA_UNSUPPORTED: 'Use a browser that supports camera access or choose an image file.',
  CAMERA_ACCESS_DENIED: 'Check camera access for this site or choose an image file.',
  CAMERA_NOT_FOUND: 'No matching camera found. Connect a camera or choose another one.',
  CAMERA_UNAVAILABLE: 'The camera is unavailable. Close other apps using it and try again.',
  CAMERA_CONSTRAINTS_UNSATISFIED: 'Try different camera settings or another camera.',
  CAMERA_PLAYBACK_FAILED: 'Could not play the camera preview. Start the camera again.',
  CAMERA_TIMEOUT: 'The camera did not start within 6 seconds. Try reopening it.',
  PREVIEW_FAILED: 'Could not draw the camera frame. Check 2D canvas support and tracking settings.',
  IMAGE_LOAD_FAILED: 'Could not load the image. Drop a file or an image URL from this site.',
  DETECTOR_LOAD_FAILED: 'Could not start the barcode detector. Check the local reader assets.',
  DETECTION_FAILED: 'Could not scan this image or frame. Try another image or restart scanning.',
}

/** Handle unfamiliar codes with a fallback as more reader failures are distinguished. */
export type QrcodeReaderErrorCode = keyof typeof readerMessages

/** Emitted by reader components or rejected by the detector. Inspect `cause` for the original failure. */
export class QrcodeReaderError extends Error {
  readonly code: QrcodeReaderErrorCode

  constructor(code: QrcodeReaderErrorCode, options?: ErrorOptions) {
    super(readerMessages[code], options)
    this.name = 'QrcodeReaderError'
    this.code = code
  }
}

const writerMessages = {
  WRITER_LOAD_FAILED: 'Could not start the barcode writer. Check the local writer assets.',
  WRITE_FAILED: 'The writer could not produce a barcode SVG. Try writing it again.',
}

/** Handle unfamiliar codes with a fallback as more writer failures are distinguished. */
export type BarcodeWriterErrorCode = keyof typeof writerMessages

/** A failure to load or run the writer, distinct from invalid input. */
export class BarcodeWriterError extends Error {
  readonly code: BarcodeWriterErrorCode

  constructor(code: BarcodeWriterErrorCode, options?: ErrorOptions) {
    super(writerMessages[code], options)
    this.name = 'BarcodeWriterError'
    this.code = code
  }
}
