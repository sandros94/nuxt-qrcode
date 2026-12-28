import type { DetectedBarcode } from 'nuxt-qrcode/reader'

export type ScanEntry = Pick<DetectedBarcode, 'format' | 'rawValue'> & { key: string }

export function useScanHistory() {
  const history = shallowReactive(new Map<string, ScanEntry>())
  const entries = computed(() => Array.from(history.values()).toReversed())
  const notice = ref('')
  const pickerKey = ref(0)

  function record(codes: DetectedBarcode[]) {
    notice.value = ''

    // Promote the whole group while preserving the detector's order within it.
    for (const { format, rawValue } of codes.toReversed()) {
      const key = `${format}:${rawValue}`
      history.delete(key)
      history.set(key, { key, format, rawValue })
    }
  }

  function clear() {
    history.clear()
    notice.value = ''
    // Unmount the image reader so pending files can't repopulate a cleared list.
    pickerKey.value++
  }

  return { entries, notice, pickerKey, record, clear }
}
