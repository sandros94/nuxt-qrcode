<script setup lang="ts">
const { data: navigation } = await useAsyncData('navigation', () =>
  queryCollectionNavigation('docs'),
)
provide('navigation', navigation)

const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs'), {
  server: false,
})

const isScanOpen = ref(false)
provide('quickScanOpen', readonly(isScanOpen))

function closeScanner() {
  isScanOpen.value = false
}

watch(useRouter().currentRoute, closeScanner)
onMounted(() => window.addEventListener('pagehide', closeScanner))
onBeforeUnmount(() => window.removeEventListener('pagehide', closeScanner))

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
    <UModal
      v-model:open="isScanOpen"
      title="Scan a QR code or barcode"
      description="Images stay on your device. The camera keeps scanning until you stop it. Closing the scanner clears the results."
    >
      <UButton
        aria-label="Scan a QR code or barcode"
        title="Scan a QR code or barcode"
        icon="i-lucide-scan-line"
        color="neutral"
        variant="outline"
        size="xl"
        class="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 size-11 justify-center rounded-full shadow-md"
      />
      <template #body>
        <LazyQuickScan v-if="isScanOpen" />
      </template>
    </UModal>
    <ClientOnly><LazyUContentSearch :files="files" :navigation="navigation" /></ClientOnly>
  </UApp>
</template>
