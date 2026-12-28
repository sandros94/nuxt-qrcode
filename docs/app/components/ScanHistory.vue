<script setup lang="ts">
import type { ScanEntry } from '~/composables/useScanHistory'

defineProps<{ entries: ScanEntry[]; notice: string }>()
const emit = defineEmits<{ clear: [] }>()

const labels: Partial<Record<ScanEntry['format'], string>> = {
  qr_code: 'QR code',
  code_128: 'Code 128',
  isbn: 'ISBN',
  ean_13: 'EAN-13',
  ean_8: 'EAN-8',
  upc_a: 'UPC-A',
  upc_e: 'UPC-E',
}

const id = useId()
const toast = useToast()

async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.add({ title: 'Result copied', icon: 'i-lucide-check' })
  } catch {
    toast.add({ title: 'Allow clipboard access or select the text to copy it.', color: 'error' })
  }
}
</script>

<template>
  <p v-if="notice" role="status" class="text-sm">{{ notice }}</p>
  <div v-if="entries.length" class="min-w-0">
    <div class="flex items-center justify-between gap-2">
      <span class="text-sm font-medium" role="status">Recent scans ({{ entries.length }})</span>
      <UButton label="Clear all" color="neutral" variant="ghost" @click="emit('clear')" />
    </div>
    <ol aria-label="Recent scans" class="max-h-64 divide-y divide-default overflow-y-auto p-1">
      <li
        v-for="({ key, format, rawValue }, index) in entries"
        :key="key"
        class="flex items-start gap-3 py-3"
      >
        <div :id="`${id}-${index}`" class="min-w-0 grow">
          <span class="block text-xs font-medium text-muted">{{ labels[format] ?? format }}</span>
          <output class="block whitespace-pre-wrap wrap-anywhere" dir="auto">{{ rawValue }}</output>
        </div>
        <UButton
          aria-label="Copy result"
          :aria-describedby="`${id}-${index}`"
          icon="i-lucide-copy"
          color="neutral"
          variant="outline"
          @click="copy(rawValue)"
        />
      </li>
    </ol>
  </div>
</template>
