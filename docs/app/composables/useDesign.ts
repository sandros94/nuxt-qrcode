import type { QRcodeSettings, SVGVariant } from 'nuxt-qrcode/core'

import { DEFAULT_PAYLOAD, designHash, designQuery, parseDesign, readPayload } from '#shared/design'

export function useDesign(variant?: SVGVariant) {
  const router = useRouter()
  const path = useRoute().path
  const value = ref<string>(DEFAULT_PAYLOAD)
  const settings = ref<QRcodeSettings>(variant ? { variant } : {})
  const linkError = ref('')

  const links = computed(() => {
    try {
      const query = new URLSearchParams(designQuery(settings.value)).toString()
      const search = query ? `?${query}` : ''
      const hash = designHash(value.value)

      return { search, hash, playground: `/playground${search}${hash}` }
    } catch {
      return undefined
    }
  })
  const playground = computed(() => links.value?.playground)

  function reset() {
    value.value = DEFAULT_PAYLOAD
    settings.value = variant ? { variant } : {}
    linkError.value = ''
  }

  onMounted(() => {
    const pathname = window.location.pathname
    let timer: number | undefined
    let restoring = false
    let heading = ''

    function navigate() {
      window.clearTimeout(timer)
      if (window.location.pathname !== pathname) return
      const { hash } = window.location
      if (hash && !hash.startsWith('#value=')) {
        heading = hash
        return
      }
      restore()
    }

    function restore() {
      restoring = true
      try {
        const { hash, search } = window.location
        heading = hash.startsWith('#value=') ? '' : hash
        const restored = parseDesign(router.resolve(`${path}${search}`).query)
        if (variant && !restored.variant) restored.variant = variant
        settings.value = restored
        value.value = readPayload(hash) ?? DEFAULT_PAYLOAD
        linkError.value = ''
      } catch {
        reset()
        linkError.value =
          'This design link is invalid. Edit the example or reset it to start again.'
      } finally {
        restoring = false
      }
    }

    restore()
    window.addEventListener('popstate', navigate)
    watch(router.currentRoute, navigate)

    watch(
      [settings, value],
      () => {
        if (restoring) return
        window.clearTimeout(timer)
        const href = window.location.href

        function replaceDesign() {
          if (window.location.pathname !== pathname || window.location.href !== href) return
          if (!links.value) {
            linkError.value =
              'This design can’t be shared. Shorten the content or reset the options.'
            return
          }

          const hash = value.value === DEFAULT_PAYLOAD ? heading : links.value.hash

          // Replace the history entry without running navigation or scrolling to a fragment.
          router.options.history.replace(`${path}${links.value.search}${hash}`)
          linkError.value = ''
        }

        // Reset must clear the current fragment even if the user immediately leaves.
        if (value.value === DEFAULT_PAYLOAD) replaceDesign()
        else timer = window.setTimeout(replaceDesign, 150)
      },
      { deep: true, flush: 'sync' },
    )

    onBeforeUnmount(() => {
      window.clearTimeout(timer)
      window.removeEventListener('popstate', navigate)
    })
  })

  return { value, settings, playground, linkError, reset }
}
