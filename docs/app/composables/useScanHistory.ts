import type { DetectedBarcode } from 'nuxt-qrcode/reader'

export type ScanEntry = Pick<DetectedBarcode, 'format' | 'rawValue'> & { key: string }

export function useScanHistory({ limit = Infinity } = {}) {
  const history = shallowReactive(new Map<string, ScanEntry>())
  const recency = new Set<string>()
  const latest = shallowRef(new Set<string>())
  const entries = computed(() =>
    Array.from(history.values())
      .toReversed()
      .map((entry) => ({
        ...entry,
        latest: latest.value.has(entry.key),
      })),
  )
  const notice = ref('')
  const pickerKey = ref(0)
  let timer: ReturnType<typeof setTimeout> | undefined
  onScopeDispose(() => clearTimeout(timer))

  function record(codes: DetectedBarcode[]) {
    if (!codes.length) return
    notice.value = ''
    const group = new Set<string>()

    // Keep display order stable on repeats. Only the eviction order changes.
    for (const { format, rawValue } of codes.toReversed()) {
      const key = `${format}:${rawValue}`
      group.add(key)
      if (!history.has(key)) history.set(key, { key, format, rawValue })
      recency.delete(key)
      recency.add(key)
    }

    for (const key of recency) {
      if (history.size <= limit) break
      recency.delete(key)
      history.delete(key)
    }

    latest.value = group
    clearTimeout(timer)
    timer = setTimeout(() => {
      latest.value = new Set()
    }, 10_000)
  }

  function clear() {
    clearTimeout(timer)
    latest.value = new Set()
    recency.clear()
    history.clear()
    notice.value = ''
    // Unmount the image reader so pending files can't repopulate a cleared list.
    pickerKey.value++
  }

  return { entries, notice, pickerKey, record, clear }
}
