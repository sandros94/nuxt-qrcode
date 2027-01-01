<script setup lang="ts">
useSeoMeta({
  title: 'Barcode playground',
  description: 'Try a barcode format, read back a label and download it or share an SVG URL.',
})
</script>

<template>
  <UContainer class="max-w-6xl py-8 sm:py-12">
    <PlaygroundNav />
    <h1 class="text-3xl font-bold tracking-tight text-highlighted sm:text-4xl">
      Barcode playground
    </h1>
    <p class="mt-3 max-w-2xl text-muted">
      Choose a format to try a sample, then enter your own value. Check the result before you print
      or share it.
    </p>
    <BarcodeEditor expanded />
  </UContainer>
</template>
