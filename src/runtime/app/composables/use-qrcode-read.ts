import type { BarcodeFormat, DetectedBarcode } from 'barcode-detector/pure'
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  type Ref,
  shallowRef,
  toValue,
  watch,
} from 'vue'

import { DEFAULT_READER_FORMATS } from '../_internal/formats'
import { useQRcodeDefaults } from '../defaults'
import type { Track } from '../reader/_scanner'

const BARCODE_FORMATS = [
  'aztec',
  'aztec_code',
  'aztec_rune',
  'code_128',
  'code_32',
  'code_39',
  'code_39_extended',
  'code_39_standard',
  'code_93',
  'codabar',
  'databar',
  'databar_expanded',
  'databar_expanded_stacked',
  'databar_limited',
  'databar_omni',
  'databar_stacked',
  'databar_stacked_omni',
  'data_matrix',
  'dx_film_edge',
  'ean_13',
  'ean_8',
  'ean_upc',
  'isbn',
  'itf',
  'itf_14',
  'maxi_code',
  'micro_qr_code',
  'pdf417',
  'compact_pdf417',
  'micro_pdf417',
  'pzn',
  'qr_code',
  'qr_code_model_1',
  'qr_code_model_2',
  'rm_qr_code',
  'telepen',
  'telepen_alpha',
  'telepen_numeric',
  'upc_a',
  'upc_e',
  'linear_codes',
  'matrix_codes',
  'gs1_codes',
  'industrial_codes',
  'retail_codes',
  'other_barcode',
  'any',
  'unknown',
] as const satisfies readonly BarcodeFormat[]

export type BarcodeFormats = Partial<Record<BarcodeFormat, boolean>>

export interface UseQRcodeReadOptions {
  formats?: MaybeRefOrGetter<BarcodeFormats>
}

export interface QRcodeReader {
  availableFormats: BarcodeFormats
  formats: ComputedRef<BarcodeFormat[]>
  cameras: Ref<MediaDeviceInfo[]>
  /** Refresh labels after camera permission is granted. */
  refreshCameras: () => Promise<void>
  selectedCamera: Ref<MediaDeviceInfo | undefined>
  constraints: Ref<MediaTrackConstraints>
  constraintOptions: { label: string; value: MediaTrackConstraints }[]
  track: Ref<Track | undefined>
  trackOptions: { label: string; value: Track | undefined }[]
}

/** Configure format, tracking and camera controls without requesting camera permission. */
export function useQRcodeRead(options: UseQRcodeReadOptions = {}): QRcodeReader {
  const defaults = useQRcodeDefaults()
  const availableFormats = reactive<BarcodeFormats>({})

  watch(
    () => {
      const overrides = toValue(options.formats)
      const enabled = new Set<BarcodeFormat>(defaults.formats ?? DEFAULT_READER_FORMATS)

      for (const format of enabled) {
        if (!BARCODE_FORMATS.includes(format)) {
          console.warn(`Unknown barcode format: ${format}`)
          enabled.add('unknown')
        }
      }

      return BARCODE_FORMATS.map((format) => overrides?.[format] ?? enabled.has(format))
    },
    (values, previous) => {
      BARCODE_FORMATS.forEach((format, index) => {
        const isEnabled = values[index]
        if (isEnabled === undefined || isEnabled === previous?.[index]) return
        availableFormats[format] = isEnabled
      })
    },
    { immediate: true },
  )

  const formats = computed<BarcodeFormat[]>(() =>
    BARCODE_FORMATS.filter((format) => availableFormats[format]),
  )

  const constraints = ref<MediaTrackConstraints>({ facingMode: 'environment' })
  const constraintOptions = [
    { label: 'rear camera', value: { facingMode: 'environment' } },
    { label: 'front camera', value: { facingMode: 'user' } },
  ]

  const cameras = shallowRef<MediaDeviceInfo[]>([])
  const selectedCamera = shallowRef<MediaDeviceInfo>()

  let devices: MediaDevices | undefined
  let revision = 0

  async function refreshCameras(): Promise<void> {
    if (!devices?.enumerateDevices) return
    const request = ++revision

    try {
      const inputs = await devices.enumerateDevices()
      if (request !== revision) return

      cameras.value = inputs.filter((device) => device.kind === 'videoinput')
      const selectedId = selectedCamera.value?.deviceId

      if (selectedId) {
        selectedCamera.value = cameras.value.find((device) => device.deviceId === selectedId)
      }
    } catch (cause) {
      if (request === revision) console.warn('Could not list available cameras.', cause)
    }
  }

  onMounted(() => {
    devices = navigator.mediaDevices
    devices?.addEventListener('devicechange', refreshCameras)
    void refreshCameras()
  })

  onBeforeUnmount(() => {
    revision++
    devices?.removeEventListener('devicechange', refreshCameras)
    devices = undefined
  })

  const trackOptions = [
    { label: 'nothing', value: undefined },
    { label: 'outline', value: paintOutline },
    { label: 'centered text', value: paintCenterText },
    { label: 'bounding box', value: paintBoundingBox },
  ]
  const track = ref<Track | undefined>(paintOutline)

  return {
    availableFormats,
    cameras,
    refreshCameras,
    selectedCamera,
    formats,
    constraintOptions,
    constraints,
    trackOptions,
    track,
  }
}

function paintOutline(detectedCodes: DetectedBarcode[], ctx: CanvasRenderingContext2D) {
  for (const { cornerPoints } of detectedCodes) {
    const [first, ...others] = cornerPoints

    ctx.strokeStyle = 'red'
    ctx.beginPath()
    ctx.moveTo(first.x, first.y)
    for (const { x, y } of others) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.stroke()
  }
}

function paintBoundingBox(detectedCodes: DetectedBarcode[], ctx: CanvasRenderingContext2D) {
  for (const {
    boundingBox: { x, y, width, height },
  } of detectedCodes) {
    ctx.lineWidth = 2
    ctx.strokeStyle = '#007bff'
    ctx.strokeRect(x, y, width, height)
  }
}

function paintCenterText(detectedCodes: DetectedBarcode[], ctx: CanvasRenderingContext2D) {
  for (const { boundingBox, rawValue } of detectedCodes) {
    const centerX = boundingBox.x + boundingBox.width / 2
    const centerY = boundingBox.y + boundingBox.height / 2
    const fontSize = Math.max(12, (50 * boundingBox.width) / ctx.canvas.width)

    ctx.font = `bold ${fontSize}px sans-serif`
    ctx.textAlign = 'center'

    ctx.lineWidth = 3
    ctx.strokeStyle = '#35495e'
    ctx.strokeText(rawValue, centerX, centerY)

    ctx.fillStyle = '#5cb984'
    ctx.fillText(rawValue, centerX, centerY)
  }
}

export {
  /** @deprecated Use useQRcodeRead instead. */
  useQRcodeRead as useQrcodeRead,
}
