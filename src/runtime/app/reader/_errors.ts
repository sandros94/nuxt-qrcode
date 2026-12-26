import { QrcodeReaderError, type QrcodeReaderErrorCode } from '../../errors'

export function toReaderError(cause: unknown, code: QrcodeReaderErrorCode): QrcodeReaderError {
  return cause instanceof QrcodeReaderError ? cause : new QrcodeReaderError(code, { cause })
}
