<script setup lang="ts">
const { data: navigation } = await useAsyncData('navigation', () =>
  queryCollectionNavigation('docs'),
)
provide('navigation', navigation)

const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs'), {
  server: false,
})

useHead({ htmlAttrs: { lang: 'en' }, meta: [{ name: 'referrer', content: 'no-referrer' }] })
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator />
    <a class="sr-only focus:not-sr-only" href="#main">Skip to content</a>
    <AppHeader />
    <UMain id="main">
      <slot />
    </UMain>
    <AppFooter />
    <ClientOnly><LazyUContentSearch :files="files" :navigation="navigation" /></ClientOnly>
  </UApp>
</template>
