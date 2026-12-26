<template>
  <img class="w-full h-full" :src="qr" alt="QR Code" />
</template>

<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'
const svg = useQrcode('https://nuxt.com')
const qr = computed(() => toDataURL(svg.value))
</script>
