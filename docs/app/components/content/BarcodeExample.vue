<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'
import { BarcodeWriterError } from 'nuxt-qrcode/errors'
import { writeBarcode } from 'nuxt-qrcode/writer'

const isbn = ref('0306406152')
const image = ref('')
const error = ref('')
const pending = ref(false)
const ready = ref(false)

onMounted(() => {
  ready.value = true
})

watch(isbn, () => {
  image.value = ''
  error.value = ''
})

async function write() {
  pending.value = true
  error.value = ''
  try {
    image.value = toDataURL(await writeBarcode(isbn.value, { format: 'isbn' }))
  } catch (cause) {
    if (cause instanceof RangeError) {
      error.value =
        'Enter a valid ISBN-10 or ISBN-13 including its check digit, without spaces or hyphens.'
    } else if (cause instanceof BarcodeWriterError && cause.code === 'WRITER_LOAD_FAILED') {
      error.value = 'Could not load the writer. Check your connection and try again.'
    } else {
      error.value = 'Could not create the label. Try writing it again.'
    }
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <form
    class="not-prose my-5 grid gap-4 rounded-xl border border-default p-5"
    @submit.prevent="write"
  >
    <UFormField label="ISBN">
      <UInput v-model="isbn" :disabled="!ready || pending" autocomplete="off" />
    </UFormField>
    <UButton
      label="Write barcode"
      class="justify-self-start"
      type="submit"
      :disabled="!ready"
      :loading="pending"
    />
    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    <template v-if="image">
      <img :src="image" :alt="`Barcode for ISBN ${isbn}`" class="max-w-full" />
      <a :href="image" download="book.svg" class="text-primary underline">Download SVG</a>
    </template>
  </form>
</template>
