import { QRcodeReaderError, type QRcodeReaderErrorCode } from '../../errors'

export function toReaderError(cause: unknown, code: QRcodeReaderErrorCode): QRcodeReaderError {
  return cause instanceof QRcodeReaderError ? cause : new QRcodeReaderError(code, { cause })
}
