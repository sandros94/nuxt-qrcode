import { encode, renderSVG, toDataURL } from 'nuxt-qrcode/core'
import type { QRcodeSettings } from 'nuxt-qrcode/core'

export function useDesignPreview(value: Ref<string>, settings: Ref<QRcodeSettings>) {
  const matrix = computed(() => {
    if (!value.value) return undefined
    const { border, ecc, minVersion, maxVersion, maskPattern, boostEcc } = settings.value

    try {
      return encode(value.value, { border, ecc, minVersion, maxVersion, maskPattern, boostEcc })
    } catch {
      return undefined
    }
  })

  const local = computed(() => {
    if (!matrix.value) return undefined

    const { foreground, background, invert, pixelPadding, radius, variant } = settings.value

    try {
      const svg = renderSVG(matrix.value, {
        foreground,
        background,
        invert,
        pixelPadding,
        radius,
        variant,
      })

      return toDataURL(svg)
    } catch {
      return undefined
    }
  })

  const body = computed(() => {
    try {
      return { value: value.value, ...designQuery(settings.value) }
    } catch {
      return undefined
    }
  })

  return { matrix, local, body, ...useServerPreview('/api/preview', body) }
}
