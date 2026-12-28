<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'

const text = ref('ciao')
const clientSVG = useQRcode(text, { variant: 'rounded' })
const { data: serverImage, error } = await useFetch('/api/generate', {
  method: 'POST',
  body: { data: text },
})
</script>

<template>
  <main>
    <h1>Compare client and server QR codes</h1>
    <label>
      Content
      <input v-model="text" name="content" aria-describedby="preview" />
    </label>
    <p id="preview">Each edit sends the content to the playground server.</p>
    <img :src="toDataURL(clientSVG)" alt="Client QR code" width="512" height="512" />
    <img v-if="serverImage" :src="serverImage" alt="Server QR code" width="512" height="512" />
    <p v-if="error" role="alert">
      Could not generate the server QR code. Check the content and try again.
    </p>
  </main>
</template>

<style scoped>
img {
  max-width: 100%;
  height: auto;
}
</style>
