<script setup lang="ts">
const { results, onDetect, error, onError } = useScanResults()
</script>

<template>
  <main>
    <h1>Scan a QR code</h1>
    <template v-if="error">
      <p role="alert">{{ error }}</p>
      <button type="button" @click="error = ''">Try again</button>
    </template>
    <template v-else>
      <QrcodeStream @error="onError" @detect="onDetect" />
      <section aria-live="polite">
        <h2>Scanned QR codes</h2>
        <p v-if="!results.length">Point your camera at a QR code.</p>
        <ul v-else>
          <li v-for="(value, index) in results" :key="index">
            <code style="overflow-wrap: anywhere">{{ value }}</code>
          </li>
        </ul>
      </section>
    </template>
  </main>
</template>
