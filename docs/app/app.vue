<script setup lang="ts">
const { seo } = useAppConfig()

useSeoMeta({
  titleTemplate: `%s - ${seo.siteName}`,
  ogSiteName: seo.siteName,
})

if (import.meta.client) {
  const route = useRoute()
  const { $plausible } = useNuxtApp()

  watch(
    () => route.path,
    (path) => $plausible?.trackPageview({ url: `${window.location.origin}${path}` }),
    { immediate: true },
  )
}
</script>

<template>
  <DocsShell>
    <NuxtLayout><NuxtPage /></NuxtLayout>
  </DocsShell>
</template>
