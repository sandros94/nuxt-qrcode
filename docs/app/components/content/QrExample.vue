<script setup lang="ts">
import type { SVGVariant } from 'nuxt-qrcode/core'

import { publicImageURL } from '#shared/design'

const props = withDefaults(
  defineProps<{
    mode?: 'client' | 'server'
    variant?: SVGVariant
    expanded?: boolean
  }>(),
  { mode: 'client', expanded: false },
)

const { value, settings, playground, linkError, reset } = useDesign(props.variant)
const { matrix, local, server, pending, serverError, previewOnServer, body } = useDesignPreview(
  value,
  settings,
)
const toast = useToast()
const image = computed(() => server.value || local.value)
const showRequest = computed(() => props.mode === 'server' || !!server.value)
const code = computed(() => {
  if (showRequest.value && body.value) {
    const request = JSON.stringify(
      { method: 'POST', body: body.value, responseType: 'text' },
      null,
      2,
    )
    return `const svg = await $fetch('/api/preview', ${request})`.replaceAll('<', '\\u003c')
  }

  const options = JSON.stringify(settings.value, null, 2)
  const content = JSON.stringify(value.value).replaceAll('<', '\\u003c')

  return `import { renderSVG, toDataURL } from 'nuxt-qrcode/core'

const svg = renderSVG(${content}, ${options})
const src = toDataURL(svg)`
})

const pngWidth = ref(512)
const validWidth = computed(
  () =>
    Number.isInteger(pngWidth.value) &&
    pngWidth.value >= (matrix.value?.size ?? 1) &&
    pngWidth.value <= 4096,
)
const widthHint = computed(() => {
  const size = matrix.value?.size
  if (!validWidth.value) return `Enter a whole number from ${size ?? 1} to 4096.`
  if (size && pngWidth.value < size * 2) {
    return `This PNG may be hard to scan. Try ${size * 4} px for four pixels per module.`
  }
  return ''
})
const exporting = ref(false)

async function downloadPNG() {
  const src = image.value
  if (!src || !validWidth.value || exporting.value) return
  const width = pngWidth.value

  exporting.value = true
  try {
    const img = new Image()
    img.src = src
    await img.decode()

    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = width
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable.')
    context.drawImage(img, 0, 0, width, width)
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!png) throw new Error('Canvas could not export a PNG.')

    const url = URL.createObjectURL(png)
    const link = document.createElement('a')
    link.download = 'qrcode.png'
    link.href = url
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    toast.add({
      title: 'Couldn’t create the PNG. Try a smaller width or download the SVG.',
      color: 'error',
    })
  } finally {
    exporting.value = false
  }
}

async function copy(text: string, title: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.add({ title, icon: 'i-lucide-check' })
  } catch {
    toast.add({ title: 'Allow clipboard access and try again.', color: 'error' })
  }
}

function copyLink(kind: 'design' | 'image') {
  try {
    const path = kind === 'design' ? playground.value : publicImageURL(value.value, settings.value)
    if (!path) return

    return copy(
      new URL(path, window.location.origin).href,
      kind === 'design' ? 'Design link copied' : 'Public image URL copied',
    )
  } catch {
    toast.add({ title: 'Shorten the content or download the SVG instead.', color: 'error' })
  }
}
</script>

<template>
  <section
    class="not-prose @container my-6 min-w-0 overflow-clip rounded-2xl border border-default bg-default"
    aria-label="QR code editor"
  >
    <div class="grid grid-cols-1 items-start gap-5 p-4 @2xl:grid-cols-2 @2xl:gap-x-8 @2xl:p-6">
      <div class="grid min-w-0 gap-2">
        <div class="flex items-center justify-between gap-3">
          <label for="qr-content" class="text-sm font-semibold text-highlighted"
            >QR code content</label
          >
          <UButton
            label="Reset"
            icon="i-lucide-rotate-ccw"
            variant="ghost"
            color="neutral"
            size="sm"
            @click="reset"
          />
        </div>
        <UTextarea
          v-model="value"
          id="qr-content"
          aria-describedby="qr-content-privacy"
          placeholder="Enter text or a URL"
          :rows="2"
          :spellcheck="false"
          class="w-full"
        />
        <p id="qr-content-privacy" class="text-xs text-muted">
          Edits appear in the URL and may stay in browser history and session storage. Use sample
          text, not secrets.
        </p>
        <p v-if="linkError" role="alert" class="text-sm text-error">{{ linkError }}</p>
      </div>

      <div
        class="grid min-w-0 gap-3 @2xl:sticky @2xl:top-20 @2xl:col-start-2 @2xl:row-span-2 @2xl:row-start-1"
      >
        <div
          class="mx-auto grid aspect-square w-full place-items-center"
          :class="expanded ? 'max-w-96' : 'max-w-72'"
        >
          <img
            v-if="image"
            :src="image"
            alt="QR code for the current content"
            class="aspect-square w-full"
          />
          <p v-else role="status" class="px-4 text-center text-sm text-muted">
            {{
              value
                ? 'Couldn’t render this design. Shorten the content or reset the options.'
                : 'Enter text or a URL to preview your QR code.'
            }}
          </p>
        </div>

        <div v-if="expanded || mode === 'server'" class="grid gap-2">
          <p v-if="server" role="status" class="text-center text-sm text-muted">Server preview</p>
          <UButton
            label="Preview on server"
            icon="i-lucide-cloud-upload"
            color="neutral"
            variant="outline"
            block
            :disabled="!local || !body || pending"
            :loading="pending"
            @click="previewOnServer"
          />
          <p class="text-xs text-muted">This sends your content and settings to the server once.</p>
          <p v-if="serverError" role="alert" class="text-sm text-error">{{ serverError }}</p>
        </div>

        <label v-if="expanded" class="flex items-center justify-between gap-2 text-sm font-medium">
          PNG width (px)
          <input
            v-model.number="pngWidth"
            type="number"
            name="png-width"
            :min="matrix?.size ?? 1"
            max="4096"
            step="1"
            :aria-invalid="!validWidth"
            :aria-describedby="widthHint ? 'png-width-hint' : undefined"
            class="w-24 rounded-md bg-default px-2 py-1 ring ring-accented"
          />
        </label>
        <p
          v-if="expanded && widthHint"
          id="png-width-hint"
          :role="validWidth ? 'status' : 'alert'"
          class="text-xs"
          :class="validWidth ? 'text-muted' : 'text-error'"
        >
          {{ widthHint }}
        </p>
        <div class="flex flex-wrap gap-2">
          <a
            v-if="image"
            :href="image"
            download="qrcode.svg"
            class="inline-flex grow items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-inverted hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <UIcon name="i-lucide-download" />
            Download SVG
          </a>
          <UButton
            v-if="expanded"
            label="Download PNG"
            icon="i-lucide-download"
            class="grow justify-center"
            :disabled="!local || !validWidth"
            :loading="exporting"
            @click="downloadPNG"
          />
          <UButton
            label="Copy design link"
            icon="i-lucide-link"
            variant="outline"
            color="neutral"
            class="grow justify-center"
            :disabled="!image || !playground"
            @click="copyLink('design')"
          />
        </div>
        <div>
          <UButton
            label="Copy public image URL"
            variant="link"
            class="px-0"
            :disabled="!image"
            @click="copyLink('image')"
          />
          <p class="text-xs text-muted">
            This URL includes your content. It’s public and may be cached. Don’t use it for secrets.
          </p>
        </div>
      </div>

      <div class="grid min-w-0 gap-5 @2xl:col-start-1">
        <EditorControls v-model="settings" :expanded="expanded" />
        <UButton
          v-if="!expanded"
          :to="playground"
          :disabled="!playground"
          external
          label="Open in playground"
          trailing-icon="i-lucide-arrow-up-right"
          block
          variant="soft"
        />
      </div>
    </div>

    <div class="min-w-0 border-t border-default bg-muted/50">
      <div class="flex items-center justify-between gap-2 px-4 pt-3 @2xl:px-6">
        <span class="text-sm font-medium text-highlighted">{{
          showRequest && body ? 'Preview request' : 'TypeScript'
        }}</span>
        <UButton
          label="Copy code"
          icon="i-lucide-copy"
          size="sm"
          color="neutral"
          variant="ghost"
          @click="copy(code, 'Code copied')"
        />
      </div>
      <LazyEditorCode :code="code" />
    </div>
  </section>
</template>
