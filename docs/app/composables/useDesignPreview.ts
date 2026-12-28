import { encode, renderSVG, toDataURL } from 'nuxt-qrcode/core'
import type { QRcodeSettings } from 'nuxt-qrcode/core'

import { designQuery } from '#shared/design'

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

    const { foreground, background, invert, pixelSize, pixelPadding, radius, variant } =
      settings.value

    try {
      const svg = renderSVG(matrix.value, {
        foreground,
        background,
        invert,
        pixelSize,
        pixelPadding,
        radius,
        variant,
      })

      return toDataURL(svg)
    } catch {
      return undefined
    }
  })

  const server = ref('')
  const serverError = ref('')
  const pending = ref(false)
  const body = computed(() => {
    try {
      return { value: value.value, ...designQuery(settings.value) }
    } catch {
      return undefined
    }
  })

  watch(body, () => {
    server.value = ''
    serverError.value = ''
  })

  async function previewOnServer() {
    const request = body.value
    if (!request || !local.value || pending.value) return

    pending.value = true
    serverError.value = ''

    try {
      const svg = await $fetch('/api/preview', {
        method: 'POST',
        body: request,
        responseType: 'text',
      })
      if (request !== body.value) return
      if (typeof svg !== 'string' || !svg.includes('<svg')) {
        serverError.value =
          'The server didn’t return an SVG. Try again or download the local preview.'
        return
      }

      server.value = toDataURL(svg)
    } catch {
      if (request === body.value) {
        serverError.value =
          'The server couldn’t render this design. Check the content and try again.'
      }
    } finally {
      pending.value = false
    }
  }

  return { local, server, serverError, pending, previewOnServer, body }
}
