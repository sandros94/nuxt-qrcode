<script setup lang="ts">
// Ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { DetectedBarcode } from 'barcode-detector/pure'
import {
  onActivated,
  onDeactivated,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  type VNode,
  watch,
} from 'vue'

import type { BarcodeFormat } from '../../_internal/publication'
import { QRcodeReaderError } from '../../errors'
import { type CameraCapabilities, startCamera } from '../reader/_camera'
import { toReaderError } from '../reader/_errors'
import { useReaderFormats } from '../reader/_formats'
import { scan, type Track } from '../reader/_scanner'

export interface QRcodeStreamProps {
  /** Camera constraints. Defaults to the rear camera. */
  constraints?: MediaTrackConstraints
  /** Minimum milliseconds between attempts. Zero scans every available frame. */
  scanInterval?: number
  /** Scan the centered preview crop (default) or the full camera frame. */
  scanArea?: 'preview' | 'frame'
  formats?: readonly BarcodeFormat[]
  /** Freeze the last frame and release the camera until scanning resumes. */
  paused?: boolean
  /** Turn on the torch when supported by the camera. */
  torch?: boolean
  /** Draw on the overlay in display coordinates. Tracking increases the scan rate. */
  track?: Track
}

export interface QRcodeStreamSlots {
  default?: (props: {}) => VNode[]
  fallback?: () => VNode[]
}

export interface QRcodeStreamEmits {
  'detect': [detectedCodes: DetectedBarcode[]]
  'camera-on': [capabilities: CameraCapabilities]
  'camera-off': []
  'error': [error: QRcodeReaderError]
}

const props = withDefaults(defineProps<QRcodeStreamProps>(), {
  constraints: () => ({ facingMode: 'environment' }),
  paused: false,
  torch: false,
})
const emit = defineEmits<QRcodeStreamEmits>()
defineSlots<QRcodeStreamSlots>()

const formats = useReaderFormats(props)
const video = useTemplateRef<HTMLVideoElement>('video')
const pauseFrame = useTemplateRef<HTMLCanvasElement>('pauseFrame')
const trackingLayer = useTemplateRef<HTMLCanvasElement>('trackingLayer')
const camera = shallowRef<AbortController>()
const isActive = ref(false)

onMounted(() => {
  isActive.value = true
})
onActivated(() => {
  isActive.value = true
})
onDeactivated(() => {
  isActive.value = false
})

// Snapshot nested constraints so equivalent inline props don't reopen the camera.
watch(
  [isActive, () => props.paused, () => JSON.stringify(props.constraints), () => props.torch],
  async ([active, paused], _, onCleanup) => {
    if (!active || paused) return

    const player = video.value
    const still = pauseFrame.value
    if (!player || !still) return

    const controller = new AbortController()
    const { signal } = controller

    function stop() {
      controller.abort()
    }

    onCleanup(() => {
      try {
        if (props.paused && camera.value === controller && player.readyState >= 2) {
          still.width = player.videoWidth
          still.height = player.videoHeight
          const context = still.getContext('2d')
          if (!context) throw new Error('Enable 2D canvas support to display the paused frame.')
          context.drawImage(player, 0, 0)
        }
      } catch (cause) {
        emit('error', toReaderError(cause, 'PREVIEW_FAILED'))
      } finally {
        stop()
      }
    })

    try {
      const capabilities = await startCamera(player, {
        constraints: props.constraints,
        torch: props.torch,
        signal,
        onEnded() {
          stop()
          emit('error', new QRcodeReaderError('CAMERA_UNAVAILABLE'))
        },
      })
      if (signal.aborted) return

      still.width = 0
      signal.addEventListener(
        'abort',
        () => {
          camera.value = undefined
          emit('camera-off')
        },
        { once: true },
      )
      camera.value = controller
      emit('camera-on', capabilities)
    } catch (cause) {
      if (signal.aborted) return
      stop()
      emit('error', toReaderError(cause, 'CAMERA_UNAVAILABLE'))
    }
  },
)

watch(camera, (controller, _, onCleanup) => {
  const canvas = trackingLayer.value
  if (!canvas) return

  canvas.width = 0
  if (!controller || !video.value) return

  onCleanup(
    scan(video.value, {
      get formats() {
        return formats.value
      },
      get scanInterval() {
        return props.scanInterval
      },
      get scanArea() {
        return props.scanArea
      },
      canvas,
      get track() {
        return props.track
      },
      onDetect: (codes) => emit('detect', codes),
      onError(error) {
        controller.abort()
        emit('error', error)
      },
    }),
  )
})

watch([() => props.track, () => props.scanArea], () => {
  if (trackingLayer.value) trackingLayer.value.width = 0
})
</script>

<template>
  <div class="qrcode-stream">
    <video
      ref="video"
      :class="{ inactive: !camera }"
      aria-label="Barcode scanner camera preview"
      autoplay
      muted
      playsinline
    />
    <canvas v-show="!camera" ref="pauseFrame" aria-hidden="true" />
    <canvas ref="trackingLayer" class="overlay" aria-hidden="true" />
    <div class="overlay">
      <slot v-if="!isActive && $slots.fallback" name="fallback" />
      <slot v-else />
    </div>
  </div>
</template>

<style scoped>
.qrcode-stream {
  position: relative;
  z-index: 0;
  width: 100%;
  height: 100%;
}

.qrcode-stream > * {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.overlay,
.inactive {
  position: absolute;
  inset: 0;
}

/* WebKit can fail to play video attached while display is none. */
.inactive {
  visibility: hidden;
}
</style>
