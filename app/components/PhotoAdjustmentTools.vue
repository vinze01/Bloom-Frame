<script setup lang="ts">
import { defaultPhoto } from '~/utils/canvas-elements'
import type { PhotoAdjustment } from '~/utils/canvas-elements'
defineProps<{ value: PhotoAdjustment }>()
const emit = defineEmits<{
  preview: [patch: Partial<PhotoAdjustment>]
  edit: [patch: Partial<PhotoAdjustment>]
}>()
const sliders = [
  { key: 'zoom', name: 'Zoom', label: 'Photo zoom', min: 0.25, max: 5, step: 0.05, unit: '×' },
  { key: 'rotation', name: 'Rotate', label: 'Photo rotation', min: -180, max: 180, step: 1, unit: '°' },
  { key: 'x', name: 'Left / right', label: 'Photo horizontal position', min: -100, max: 100, step: 1, unit: '%' },
  { key: 'y', name: 'Up / down', label: 'Photo vertical position', min: -100, max: 100, step: 1, unit: '%' },
] as const
</script>
<template>
  <div class="tool-group photo-editor-tools">
    <div class="photo-editor-fit">
      <label>
        Fit
        <select
          aria-label="Photo fit"
          :value="value.fit"
          @change="
            emit('edit', {
              fit: ($event.target as HTMLSelectElement).value as PhotoAdjustment['fit'],
            })
          "
        >
          <option value="cover">Fill frame</option>
          <option value="contain">Show full photo</option>
        </select>
      </label>
      <button class="text-link" aria-label="Reset photo adjustments" @click="emit('edit', defaultPhoto)">
        Reset
      </button>
    </div>
    <div class="photo-editor-sliders">
      <label v-for="slider in sliders" :key="slider.key">
        <span class="photo-editor-slider-title">
          {{ slider.name }}
          <span aria-hidden="true">{{ value[slider.key] }}{{ slider.unit }}</span>
        </span>
        <input
          type="range"
          :aria-label="slider.label"
          :min="slider.min"
          :max="slider.max"
          :step="slider.step"
          :value="value[slider.key]"
          @input="emit('preview', { [slider.key]: Number(($event.target as HTMLInputElement).value) })"
          @change="emit('edit', { [slider.key]: Number(($event.target as HTMLInputElement).value) })"
        />
      </label>
    </div>
    <p class="field-note">Drag the photo to reposition it. Pinch to zoom.</p>
  </div>
</template>
