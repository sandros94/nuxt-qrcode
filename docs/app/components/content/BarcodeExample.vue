<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'
import { BarcodeWriterError } from 'nuxt-qrcode/errors'
import { writeBarcode } from 'nuxt-qrcode/writer'

const format = ref<'isbn' | 'ismn'>('isbn')
const identifier = computed(() => format.value.toUpperCase())
const value = ref('0306406152')
const image = ref('')
const error = ref('')
const pending = ref(false)
const ready = ref(false)

onMounted(() => {
  ready.value = true
})

watch(format, () => {
  value.value = format.value === 'isbn' ? '0306406152' : 'M260000438'
})

watch([value, format], () => {
  image.value = ''
  error.value = ''
})

async function write() {
  pending.value = true
  error.value = ''
  try {
    image.value = toDataURL(await writeBarcode(value.value, { format: format.value }))
  } catch (cause) {
    if (cause instanceof RangeError) {
      error.value = `Enter a valid ${identifier.value} including its check digit, without spaces or hyphens.`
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
    <label
      >Example
      <select
        v-model="format"
        :disabled="!ready || pending"
        class="ms-2 rounded-md border border-default bg-default p-2"
      >
        <option value="isbn">Book</option>
        <option value="ismn">Notated music</option>
      </select>
    </label>
    <UFormField :label="identifier">
      <UInput v-model="value" :disabled="!ready || pending" autocomplete="off" />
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
      <img :src="image" :alt="`Barcode for ${identifier} ${value}`" class="max-w-full" />
      <EditorReadBack :src="image" :format="format" />
      <a :href="image" :download="`${format}.svg`" class="text-primary underline">Download SVG</a>
    </template>
  </form>
</template>
