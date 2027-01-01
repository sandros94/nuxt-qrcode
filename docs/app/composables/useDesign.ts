export function useDesign<T>(
  settings: Ref<T>,
  options: {
    playground: string
    defaultValue: string
    defaults: () => T
    parse: (query: Record<string, unknown>) => T
    serialize: (settings: T) => Record<string, string>
  },
) {
  const router = useRouter()
  const path = useRoute().path
  const value = ref(options.defaultValue)
  const linkError = ref('')

  const links = computed(() => {
    try {
      const query = new URLSearchParams(options.serialize(settings.value)).toString()
      const search = query ? `?${query}` : ''
      const hash = designHash(value.value)

      return { search, hash, playground: `${options.playground}${search}${hash}` }
    } catch {
      return undefined
    }
  })
  const playground = computed(() => links.value?.playground)

  function reset() {
    value.value = options.defaultValue
    settings.value = options.defaults()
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
        settings.value = search
          ? options.parse(router.resolve(`${path}${search}`).query)
          : options.defaults()
        value.value = readPayload(hash) ?? options.defaultValue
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

          const hash = value.value === options.defaultValue ? heading : links.value.hash

          // Replace the history entry without running navigation or scrolling to a fragment.
          router.options.history.replace(`${path}${links.value.search}${hash}`)
          linkError.value = ''
        }

        // Reset must clear the current fragment even if the user immediately leaves.
        if (value.value === options.defaultValue) replaceDesign()
        else timer = window.setTimeout(replaceDesign, 150)
      },
      { deep: true, flush: 'sync' },
    )

    onBeforeUnmount(() => {
      window.clearTimeout(timer)
      window.removeEventListener('popstate', navigate)
    })
  })

  return { value, playground, linkError, reset }
}
