<script setup lang="ts">
useSeoMeta({
  title: 'QR code playground',
  description: 'Design a QR code in your browser. Download the SVG or copy the code for your app.',
})
</script>

<template>
  <UContainer class="max-w-6xl py-8 sm:py-12">
    <PlaygroundNav />
    <h1 class="text-3xl font-bold tracking-tight text-highlighted sm:text-4xl">
      QR code playground
    </h1>
    <p class="mt-3 max-w-2xl text-muted">
      Edit the design in your browser. Keep a light background and a clear border, then test the
      code with your phone.
    </p>
    <QrExample expanded />
  </UContainer>
</template>
