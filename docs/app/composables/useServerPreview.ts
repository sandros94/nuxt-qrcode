import { toDataURL } from 'nuxt-qrcode/core'

export function useServerPreview(
  path: '/api/preview' | '/api/preview/barcode',
  body: Readonly<Ref<Record<string, string> | undefined>>,
) {
  const server = ref('')
  const serverError = ref('')
  const pending = ref(false)

  watch(body, () => {
    server.value = ''
    serverError.value = ''
  })

  async function previewOnServer() {
    const request = body.value
    if (!request || pending.value) return

    pending.value = true
    serverError.value = ''

    try {
      const svg = await $fetch(path, {
        method: 'POST',
        body: request,
        responseType: 'text',
      })
      if (request !== body.value) return
      if (typeof svg !== 'string' || !svg.startsWith('<svg ')) {
        serverError.value =
          'The server didn’t return an SVG. Try again or download the local preview.'
        return
      }

      server.value = toDataURL(svg)
    } catch (error) {
      if (request !== body.value) return
      serverError.value =
        error instanceof Error && 'statusCode' in error && error.statusCode === 429
          ? 'Too many preview requests. Try again in a minute or use the local image.'
          : 'The server couldn’t render this design. Check the content and try again.'
    } finally {
      pending.value = false
    }
  }

  return { server, serverError, pending, previewOnServer }
}
