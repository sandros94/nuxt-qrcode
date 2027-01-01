<script setup lang="ts">
import { toDataURL } from 'nuxt-qrcode/core'
import { writeBarcode } from 'nuxt-qrcode/writer'

const props = defineProps<{ expanded?: boolean }>()
const defaults = () => parseBarcodeDesign({ format: 'code_128' })
const settings = ref(defaults())
const sample = computed(() => barcodeSamples[settings.value.format])
const { value, playground, linkError, reset } = useDesign(settings, {
  playground: '/playground/barcodes',
  defaultValue: barcodeSamples.code_128.value,
  defaults,
  parse: parseBarcodeDesign,
  serialize: barcodeQuery,
})
const { copy, downloadPNG, exporting } = useImageExport()
const ready = ref(false)
const label = useTemplateRef('label')
const dimensions = ref('')

function measure() {
  const img = label.value
  if (img?.naturalWidth) dimensions.value = `${img.naturalWidth} × ${img.naturalHeight} px`
}

onMounted(() => {
  ready.value = true
  measure()
})

// Only the fixed example belongs in the server HTML. Edits and URL fragments stay local.
const { data: ticket } = await useAsyncData('barcode-ticket', async () =>
  toDataURL(await writeBarcode(barcodeSamples.code_128.value, defaults())),
)
const local = ref(ticket.value ?? '')
const error = ref(local.value ? '' : 'Could not load the sample. Try again.')
const request = computed(() => ({ ...barcodeQuery(settings.value), value: value.value }))
const { server, serverError, pending, previewOnServer } = useServerPreview(
  '/api/preview/barcode',
  request,
)
const image = computed(() => server.value || local.value)
watch(image, () => {
  dimensions.value = ''
})
const code = computed(() => {
  const content = JSON.stringify(value.value).replaceAll('<', '\\u003c')
  return `import { writeBarcode } from 'nuxt-qrcode/writer'\n\nconst svg = await writeBarcode(${content}, ${JSON.stringify(settings.value, null, 2)})`
})

watch(request, (input, _, onCleanup) => {
  error.value = ''
  if (
    input.format === 'code_128' &&
    input.value === barcodeSamples.code_128.value &&
    input.scale === '3' &&
    input.showText === 'true' &&
    ticket.value
  ) {
    local.value = ticket.value
    return
  }
  local.value = ''
  const timer = setTimeout(write, 150)
  onCleanup(() => clearTimeout(timer))
})

async function write() {
  const input = request.value
  error.value = ''
  try {
    const svg = await writeBarcode(input.value, settings.value)
    if (input === request.value) local.value = toDataURL(svg)
  } catch (cause) {
    if (input !== request.value) return
    error.value =
      cause instanceof RangeError
        ? `Check the ${sample.value.label} value. ${input.format === 'code_128' ? 'Shorten the text or remove non-ASCII characters.' : 'Include the check digit and remove separators.'}`
        : 'Could not load or run the writer. Check your connection and try again.'
  }
}

function copyLink(kind: 'design' | 'image') {
  const query = new URLSearchParams(request.value)
  query.sort()
  const path = kind === 'design' ? playground.value : `/api/v1/barcode.svg?${query}`
  if (path)
    return copy(
      new URL(path, window.location.origin).href,
      kind === 'design' ? 'Design link copied' : 'Public image URL copied',
    )
}
</script>

<template>
  <section
    class="not-prose @container my-6 min-w-0 rounded-2xl border border-default bg-default"
    aria-label="Barcode editor"
  >
    <div class="grid min-w-0 grid-cols-1 items-start gap-5 p-4 @2xl:grid-cols-2 @2xl:p-6">
      <div class="grid min-w-0 gap-4">
        <div class="flex items-center justify-between gap-3">
          <label for="barcode-format" class="text-sm font-semibold">Barcode format</label>
          <UButton label="Reset" color="neutral" variant="ghost" size="sm" @click="reset" />
        </div>
        <select
          id="barcode-format"
          v-model="settings.format"
          :disabled="!ready"
          class="rounded-md bg-default p-2 ring ring-accented"
          @change="value = sample.value"
        >
          <option v-for="(item, key) in barcodeSamples" :key="key" :value="key">
            {{ item.label }}
          </option>
        </select>
        <UFormField label="Barcode value" :help="sample.hint">
          <UInput
            v-model="value"
            :disabled="!ready"
            autocomplete="off"
            :spellcheck="false"
            class="w-full"
            aria-describedby="barcode-privacy"
          />
        </UFormField>
        <p id="barcode-privacy" class="text-xs text-muted">
          Edits appear in the URL and may stay in browser history and session storage. Use sample
          values, not secrets.
        </p>
        <p v-if="linkError" role="alert" class="text-sm text-error">{{ linkError }}</p>
        <label class="flex items-center justify-between text-sm font-medium"
          >Module width
          <select
            v-model.number="settings.scale"
            :disabled="!ready"
            class="rounded-md bg-default p-2 ring ring-accented"
          >
            <option v-for="width in 8" :key="width" :value="width">{{ width }} px</option>
          </select>
        </label>
        <USwitch v-model="settings.showText" :disabled="!ready" label="Show text" />
      </div>
      <div class="grid min-w-0 gap-3">
        <div class="grid min-h-36 place-items-center rounded-lg border border-default p-2">
          <img
            v-if="image"
            ref="label"
            :src="image"
            :alt="`Barcode for ${value}`"
            class="max-w-full"
            @load="measure"
          />
          <div v-else-if="error" class="grid gap-2">
            <p role="alert" class="text-sm text-error">{{ error }}</p>
            <UButton label="Try again" class="justify-self-start" @click="write" />
          </div>
          <p v-else role="status">Drawing barcode…</p>
        </div>
        <p v-if="dimensions" class="text-center text-xs text-muted">{{ dimensions }}</p>
        <EditorReadBack v-if="image" :src="image" :format="settings.format" />
        <template v-if="props.expanded">
          <p v-if="server" role="status" class="text-sm">Server preview</p>
          <UButton
            label="Preview on server"
            color="neutral"
            variant="outline"
            block
            :disabled="!local"
            :loading="pending"
            @click="previewOnServer"
          />
          <p class="text-xs text-muted">This sends the value and settings to the server once.</p>
          <p v-if="serverError" role="alert" class="text-sm text-error">{{ serverError }}</p>
          <div class="flex flex-wrap gap-2">
            <a
              v-if="image"
              :href="image"
              download="barcode.svg"
              class="grow rounded-md bg-primary px-3 py-2 text-center text-sm font-medium text-inverted"
              >Download SVG</a
            >
            <UButton
              label="Download PNG"
              class="grow justify-center"
              :disabled="!image"
              :loading="exporting"
              @click="downloadPNG(image, { filename: 'barcode.png' })"
            />
          </div>
          <UButton
            label="Copy design link"
            variant="outline"
            block
            :disabled="!image || !playground"
            @click="copyLink('design')"
          />
          <UButton
            label="Copy public image URL"
            variant="outline"
            block
            :disabled="!image"
            @click="copyLink('image')"
          />
          <p class="text-xs text-muted">
            The image URL includes your value. Anyone can use it and the SVG can be cached for a
            year.
          </p>
        </template>
        <UButton
          v-else
          :to="playground"
          external
          :disabled="!image || !playground"
          label="Open in playground"
          block
          variant="soft"
        />
      </div>
    </div>
    <div v-if="expanded" class="min-w-0 border-t border-default bg-muted/50">
      <div class="flex items-center justify-between px-4 pt-3">
        <span class="text-sm font-medium">TypeScript</span>
        <UButton
          label="Copy code"
          color="neutral"
          variant="ghost"
          size="sm"
          @click="copy(code, 'Code copied')"
        />
      </div>
      <LazyEditorCode :code="code" />
    </div>
  </section>
</template>
