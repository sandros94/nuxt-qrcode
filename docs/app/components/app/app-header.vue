<script setup lang="ts">
import { useDocsAreas } from '~/composables/useDocsAreas'

const { seo, repository } = useAppConfig()
const { area, links, sidebar } = useDocsAreas()
</script>

<template>
  <UHeader>
    <template #left>
      <NuxtLink
        to="/"
        class="flex items-center gap-2 font-heading text-lg font-semibold text-highlighted"
      >
        <UIcon name="i-lucide-qr-code" class="size-7 text-primary" />{{ seo.siteName }}
      </NuxtLink>
    </template>
    <UNavigationMenu :items="links" variant="link" />
    <template #right>
      <UContentSearchButton />
      <UColorModeButton />
      <UButton
        :to="repository"
        target="_blank"
        aria-label="Nuxt QRCode on GitHub"
        color="neutral"
        variant="ghost"
        icon="i-simple-icons-github"
      />
    </template>
    <template #body>
      <UNavigationMenu :items="links" orientation="vertical" />
      <template v-if="sidebar.length">
        <USeparator type="dashed" class="my-4" />
        <UContentNavigation :key="area?.path" highlight :navigation="sidebar" />
      </template>
    </template>
  </UHeader>
</template>
