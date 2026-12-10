<script setup lang="ts">
import { defaultPhoto } from '~/utils/canvas-elements'
import type { PhotoAdjustment } from '~/utils/canvas-elements'
defineProps<{ index: number; value: PhotoAdjustment }>()
const emit = defineEmits<{ edit: [patch: Partial<PhotoAdjustment>] }>()
const sliders = [
  { key: 'zoom', name: 'Photo zoom', min: 0.25, max: 5, step: 0.05 },
  { key: 'x', name: 'Photo horizontal position', min: -100, max: 100, step: 1 },
  { key: 'y', name: 'Photo vertical position', min: -100, max: 100, step: 1 },
  { key: 'rotation', name: 'Photo rotation', min: -180, max: 180, step: 1 },
] as const
</script>
<template>
  <div class="tool-group">
    <h2>Adjust photo {{ index + 1 }}</h2>
    <p class="field-note">
      Drag inside the frame to crop. On touch screens, pinch to zoom.
    </p>
    <label
      >Photo fit
      <select
        :value="value.fit"
        @change="
          emit('edit', {
            fit: ($event.target as HTMLSelectElement)
              .value as PhotoAdjustment['fit'],
          })
        "
      >
        <option value="cover">Fill frame</option>
        <option value="contain">Show full photo</option>
      </select>
    </label>
    <label v-for="slider in sliders" :key="slider.key"
      >{{ slider.name }}
      <input
        type="range"
        :min="slider.min"
        :max="slider.max"
        :step="slider.step"
        :value="value[slider.key]"
        @change="
          emit('edit', {
            [slider.key]: Number(($event.target as HTMLInputElement).value),
          })
        "
      />
    </label>
    <button class="text-link" @click="emit('edit', defaultPhoto)">
      Reset photo adjustments
    </button>
  </div>
</template>
