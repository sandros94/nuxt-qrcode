import type { DetectedBarcode } from 'barcode-detector/pure'
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, shallowRef } from 'vue'

// Image scanning ported from gruhn/vue-qrcode-reader 5.7.3 (MIT).
import type { BarcodeFormat } from '../../_internal/publication'
import { QRcodeReaderError } from '../../errors'
import { createReader, type Detector } from './_detector'
import { toReaderError } from './_errors'
import { useReaderFormats } from './_formats'

export function useImageReader(
  props: { formats?: readonly BarcodeFormat[] },
  emit: {
    (event: 'detect', codes: DetectedBarcode[]): void
    (event: 'error', error: QRcodeReaderError): void
  },
) {
  const formats = useReaderFormats(props)
  const controller = shallowRef<AbortController>()

  function start() {
    controller.value ??= new AbortController()
  }

  function stop() {
    controller.value?.abort()
    controller.value = undefined
  }

  onMounted(start)
  onActivated(start)
  onDeactivated(stop)
  onBeforeUnmount(stop)

  async function readImages(images: (File | string)[]): Promise<void> {
    const signal = controller.value?.signal
    if (!signal || !images.length) return

    const selectedFormats = formats.value
    let detector: Detector | undefined
    for (const image of images) {
      if (signal.aborted) return
      if (!selectedFormats.length) {
        emit('detect', [])
        continue
      }

      try {
        const source = typeof image === 'string' ? await readURL(image, { signal }) : image
        if (signal.aborted) return

        detector ??= await createReader(selectedFormats, signal)
        if (signal.aborted) return

        const codes = await detector.detect(source)
        if (!signal.aborted) emit('detect', codes)
      } catch (cause) {
        if (!signal.aborted) emit('error', toReaderError(cause, 'DETECTION_FAILED'))
      }
    }
  }

  async function onChange(event: Event): Promise<void> {
    const input = event.currentTarget
    if (!(input instanceof HTMLInputElement) || !input.files) return
    const images = Array.from(input.files)
    input.value = ''
    await readImages(images)
  }

  return { isActive: computed(() => Boolean(controller.value)), readImages, onChange }
}

async function readURL(source: string, { signal }: { signal: AbortSignal }): Promise<Blob> {
  try {
    const url = new URL(source)
    const localImage = url.protocol === 'data:' && /^data:image\//i.test(source)
    const sameOrigin =
      ['http:', 'https:', 'blob:'].includes(url.protocol) && url.origin === location.origin
    if (!localImage && !sameOrigin) {
      throw new QRcodeReaderError('IMAGE_LOAD_FAILED')
    }

    const response = await fetch(url, { mode: 'same-origin', signal })
    if (!response.ok) throw new Error(`Image request failed with status ${response.status}.`)

    return await response.blob()
  } catch (cause) {
    throw toReaderError(cause, 'IMAGE_LOAD_FAILED')
  }
}
