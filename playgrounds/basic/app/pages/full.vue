<script setup lang="ts">
const {
  availableFormats,
  cameras,
  constraints,
  refreshCameras,
  selectedCamera,
  formats,
  trackOptions,
  track,
} = useQrcodeRead()

const cameraConstraints = computed(() => {
  const deviceId = selectedCamera.value?.deviceId
  return deviceId ? { deviceId: { exact: deviceId } } : constraints.value
})

const { results, onDetect, error, onError } = useScanResults()

function onCameraReady() {
  error.value = ''
  return refreshCameras()
}
</script>

<template>
  <main>
    <h1>Scan barcodes</h1>
    <p>
      <label for="camera">Camera</label>
      <select id="camera" v-model="selectedCamera" name="camera">
        <option :value="undefined">Automatic (prefer rear camera)</option>
        <option v-for="(camera, index) in cameras" :key="camera.deviceId || index" :value="camera">
          {{ camera.label || `Camera ${index + 1}` }}
        </option>
      </select>
    </p>

    <p>
      <label for="tracking">Highlight detected codes</label>
      <select id="tracking" v-model="track" name="tracking">
        <option v-for="{ label, value } in trackOptions" :key="label" :value="value">
          {{ label }}
        </option>
      </select>
    </p>

    <fieldset>
      <legend>Formats to scan</legend>
      <p>Selecting more formats can slow down detection.</p>
      <label v-for="(_, format) in availableFormats" :key="format">
        <input v-model="availableFormats[format]" type="checkbox" :name="format" />
        {{ format }}
      </label>
    </fieldset>

    <p v-if="!formats.length" role="status">Select a format to start scanning.</p>
    <template v-else>
      <p v-if="error" role="alert">{{ error }}</p>
      <QrcodeStream
        :constraints="cameraConstraints"
        :track
        :formats
        @camera-on="onCameraReady"
        @error="onError"
        @detect="onDetect"
      />
    </template>
    <p role="status" style="overflow-wrap: anywhere">
      Last scan: {{ results.join(', ') || 'No codes yet' }}
    </p>
  </main>
</template>

<style scoped>
label {
  display: inline-block;
  margin-right: 10px;
}
</style>
