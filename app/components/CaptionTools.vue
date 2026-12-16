<script setup lang="ts">
import { fonts } from '~/utils/canvas-elements'
import type { CaptionStyle } from '~/utils/canvas-elements'
defineProps<{ value: CaptionStyle; ink: string }>()
const emit = defineEmits<{ edit: [patch: Partial<CaptionStyle>] }>()
const sliders = [
  { key: 'size', name: 'Font size', min: 14, max: 76, step: 1 },
  { key: 'spacing', name: 'Letter spacing', min: -2, max: 12, step: 0.25 },
  { key: 'lineHeight', name: 'Line height', min: 0.8, max: 2, step: 0.05 },
  { key: 'x', name: 'Text horizontal position', min: 0, max: 100, step: 1 },
  { key: 'y', name: 'Text vertical position', min: -100, max: 15, step: 1 },
] as const
</script>
<template>
  <details>
    <summary>Caption typography</summary>
    <label
      >Font family
      <select
        :value="value.family"
        @change="
          emit('edit', {
            family: ($event.target as HTMLSelectElement)
              .value as CaptionStyle['family'],
          })
        "
      >
        <option v-for="(font, key) in fonts" :key="key" :value="key">
          {{ font.name }}
        </option>
      </select>
    </label>
    <label
      >Font weight
      <select
        :value="value.weight"
        @change="
          emit('edit', {
            weight: Number(($event.target as HTMLSelectElement).value),
          })
        "
      >
        <option :value="400">Regular</option>
        <option :value="700">Bold</option>
      </select>
    </label>
    <label
      >Text alignment
      <select
        :value="value.align"
        @change="
          emit('edit', {
            align: ($event.target as HTMLSelectElement)
              .value as CaptionStyle['align'],
          })
        "
      >
        <option value="left">Left</option>
        <option value="center">Center</option>
        <option value="right">Right</option>
      </select>
    </label>
    <div class="color-fields">
      <label
        >Font color<input
          type="color"
          :value="value.color || ink"
          @change="
            emit('edit', { color: ($event.target as HTMLInputElement).value })
          "
      /></label>
      <label v-if="value.highlight"
        >Highlight color<input
          type="color"
          :value="value.highlight"
          @change="
            emit('edit', {
              highlight: ($event.target as HTMLInputElement).value,
            })
          "
      /></label>
    </div>
    <label class="check"
      ><input
        type="checkbox"
        :checked="!!value.highlight"
        @change="
          emit('edit', {
            highlight: ($event.target as HTMLInputElement).checked
              ? '#f5dfb1'
              : '',
          })
        "
      />
      Highlight caption</label
    >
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
  </details>
</template>
