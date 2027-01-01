<script setup lang="ts">
import { createDetector, type BarcodeFormat } from 'nuxt-qrcode/reader'

const props = defineProps<{ src: string; format: BarcodeFormat }>()
const result = ref('')
const pending = ref(false)
watch(
  () => props.src,
  () => {
    result.value = ''
  },
)

async function read() {
  const { src, format } = props
  pending.value = true
  result.value = ''
  try {
    const image = new Image()
    image.src = src
    await image.decode()
    const detector = await createDetector([format])
    const codes = await detector.detect(image)
    if (props.src !== src) return
    result.value = codes.length
      ? `Read: ${codes.map((code) => code.rawValue).join(', ')}`
      : 'No match. Try a larger image or a simpler design.'
  } catch {
    if (props.src === src)
      result.value = 'Could not read the image. Try again or scan it with another device.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="grid min-w-0 gap-2">
    <UButton
      :label="format === 'qr_code' ? 'Read this QR code' : 'Read this barcode'"
      icon="i-lucide-scan-line"
      color="neutral"
      variant="outline"
      block
      :loading="pending"
      @click="read"
    />
    <p v-if="result" role="status" class="text-sm whitespace-pre-wrap wrap-anywhere" dir="auto">
      {{ result }}
    </p>
  </div>
</template>
