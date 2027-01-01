export function useImageExport() {
  const toast = useToast()
  const exporting = ref(false)

  async function downloadPNG(
    src: string,
    { filename, width }: { filename: string; width?: number },
  ) {
    if (!src || exporting.value) return
    exporting.value = true
    try {
      const img = new Image()
      img.src = src
      await img.decode()

      const canvas = document.createElement('canvas')
      canvas.width = width ?? img.naturalWidth
      canvas.height = width ?? img.naturalHeight
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas is unavailable.')
      context.drawImage(img, 0, 0, canvas.width, canvas.height)
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!png) throw new Error('Canvas could not export a PNG.')

      const url = URL.createObjectURL(png)
      const link = document.createElement('a')
      link.download = filename
      link.href = url
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      toast.add({
        title: 'Couldn’t create the PNG. Try a smaller size or download the SVG.',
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

  return { copy, downloadPNG, exporting }
}
