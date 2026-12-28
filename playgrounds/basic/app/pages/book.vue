<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'
import { writeBarcode } from 'nuxt-qrcode/writer'

const isbn = '9780306406157'
const { data, error } = await useAsyncData('book', () => writeBarcode(isbn, { format: 'isbn' }))
</script>

<template>
  <main>
    <h1>ISBN {{ isbn }}</h1>
    <p v-if="error" role="alert">Could not write this book label.</p>
    <img v-if="data" :src="toDataURL(data)" :alt="`Barcode for ISBN ${isbn}`" />
    <a href="/api/book.svg" download="book.svg">Download the server SVG</a>
  </main>
</template>
