<script setup lang="ts">
const { area, sidebar } = useDocsAreas()
</script>

<template>
  <UContainer>
    <UPage>
      <template #left>
        <UPageAside>
          <UContentNavigation :key="area?.path" highlight :navigation="sidebar" />
        </UPageAside>
      </template>
      <slot />
    </UPage>
  </UContainer>
</template>
