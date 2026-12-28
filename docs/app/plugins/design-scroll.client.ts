export default defineNuxtPlugin(() => {
  const router = useRouter()
  const { options } = router
  let scroll = options.scrollBehavior

  const scrollDesign: typeof scroll = (to, from, savedPosition) => {
    if (to.hash.startsWith('#value=')) return savedPosition ?? false
    return scroll?.(to, from, savedPosition)
  }

  // Nuxt replaces its initial scroll handler after hydration.
  router.beforeResolve((to) => {
    if (!to.hash.startsWith('#value=') || options.scrollBehavior === scrollDesign) return
    scroll = options.scrollBehavior
    options.scrollBehavior = scrollDesign
  })
})
