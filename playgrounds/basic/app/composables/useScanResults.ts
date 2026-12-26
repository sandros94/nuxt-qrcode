import type { QrcodeReaderError, QrcodeReaderErrorCode } from 'nuxt-qrcode/errors'
import type { DetectedBarcode } from 'nuxt-qrcode/reader'

const CAMERA_ERRORS = new Map<QrcodeReaderErrorCode, string>([
  ['CAMERA_ACCESS_DENIED', 'Allow camera access in your browser settings and try again.'],
  ['CAMERA_NOT_FOUND', 'No camera found. Connect a camera and try again.'],
  ['CAMERA_UNAVAILABLE', 'Close other apps using your camera and try again.'],
  [
    'CAMERA_CONSTRAINTS_UNSATISFIED',
    'The camera does not support these settings. Try another camera.',
  ],
  ['INSECURE_CONTEXT', 'Open this page over HTTPS or on localhost to use your camera.'],
  ['CAMERA_UNSUPPORTED', 'Use a browser that supports camera access.'],
  ['CAMERA_TIMEOUT', 'The camera took too long to start. Try again.'],
  ['CAMERA_PLAYBACK_FAILED', 'The preview could not start. Try starting the camera again.'],
  ['DETECTOR_LOAD_FAILED', 'Could not load the scanner. Check your connection and try again.'],
])

export function useScanResults() {
  const results = ref<string[]>([])

  function onDetect(codes: DetectedBarcode[]) {
    results.value = codes.map((code) => code.rawValue)
  }

  const error = ref('')

  function onError({ code }: QrcodeReaderError) {
    error.value = CAMERA_ERRORS.get(code) ?? 'Could not scan. Try restarting the camera.'
  }

  return { results, onDetect, error, onError }
}
