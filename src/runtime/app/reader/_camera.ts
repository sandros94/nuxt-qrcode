// Camera startup and capability handling ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import { QRcodeReaderError } from '../../errors'
import { toReaderError } from './_errors'

export type CameraCapabilities = Partial<MediaTrackCapabilities> & { torch?: boolean }

interface CameraOptions {
  constraints: MediaTrackConstraints
  torch: boolean
  signal: AbortSignal
  onEnded: () => void
}

export async function startCamera(
  video: HTMLVideoElement,
  { constraints, torch, signal, onEnded }: CameraOptions,
): Promise<CameraCapabilities> {
  if (!window.isSecureContext) {
    throw new QRcodeReaderError('INSECURE_CONTEXT')
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new QRcodeReaderError('CAMERA_UNSUPPORTED')
  }

  const stream = await requestCamera(constraints)

  function stop() {
    for (const track of stream.getTracks()) track.stop()
    if (video.srcObject === stream) video.srcObject = null
  }

  // A permission prompt can outlive the camera that requested it.
  if (signal.aborted) {
    stop()
    return {}
  }

  signal.addEventListener('abort', stop, { once: true })
  const [track] = stream.getVideoTracks()
  if (!track || track.readyState === 'ended') {
    throw new QRcodeReaderError('CAMERA_UNAVAILABLE')
  }

  track.addEventListener('ended', onEnded, { signal })
  video.srcObject = stream
  await play(video, { signal })
  if (signal.aborted) return {}

  const capabilities: CameraCapabilities = track.getCapabilities?.() ?? {}
  if (torch && capabilities.torch) {
    const settings: MediaTrackConstraintSet & { torch: boolean } = { torch: true }
    try {
      await track.applyConstraints({ advanced: [settings] })
    } catch (cause) {
      throw toReaderError(cause, 'CAMERA_CONSTRAINTS_UNSATISFIED')
    }
  }

  return capabilities
}

async function requestCamera(constraints: MediaTrackConstraints): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: false, video: constraints })
  } catch (cause) {
    if (cause instanceof Error || cause instanceof DOMException) {
      switch (cause.name) {
        case 'NotAllowedError':
          throw new QRcodeReaderError('CAMERA_ACCESS_DENIED', { cause })
        case 'NotFoundError':
          throw new QRcodeReaderError('CAMERA_NOT_FOUND', { cause })
        case 'OverconstrainedError':
          throw new QRcodeReaderError('CAMERA_CONSTRAINTS_UNSATISFIED', { cause })
      }
    }
    throw toReaderError(cause, 'CAMERA_UNAVAILABLE')
  }
}

async function play(video: HTMLVideoElement, { signal }: { signal: AbortSignal }) {
  let timeout: ReturnType<typeof setTimeout> | undefined
  const listeners = new AbortController()

  try {
    await new Promise<void>((resolve, reject) => {
      const options = { signal: listeners.signal }
      signal.addEventListener('abort', () => resolve(), options)
      video.addEventListener('error', () => reject(video.error), options)

      timeout = setTimeout(() => {
        reject(new QRcodeReaderError('CAMERA_TIMEOUT'))
      }, 6000)

      // Some cameras report incomplete capabilities until shortly after playback starts.
      function ready() {
        if (signal.aborted || listeners.signal.aborted) return
        clearTimeout(timeout)
        timeout = setTimeout(resolve, 500)
      }

      // A frame can load before the browser accepts playback.
      Promise.resolve(video.play()).then(() => {
        if (video.readyState >= 2) ready()
        else video.addEventListener('loadeddata', ready, { ...options, once: true })
      }, reject)
    })
  } catch (cause) {
    throw toReaderError(cause, 'CAMERA_PLAYBACK_FAILED')
  } finally {
    listeners.abort()
    clearTimeout(timeout)
  }
}
