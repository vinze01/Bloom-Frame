<script setup lang="ts">
import { ArrowDown, ArrowUp, Copy, ImagePlus, Trash2 } from 'lucide-vue-next'
import { stickerGroups, stickerName } from '~/data/stickers'
import type { Sticker, StickerKind } from '~/data/templates'
const props = defineProps<{ stickers: Sticker[]; selected: number | null }>()
const emit = defineEmits<{
  add: [kind: StickerKind, image?: { source: string; aspect: number }]
  select: [index: number]
  edit: [patch: Partial<Sticker>]
  duplicate: []
  remove: []
  layer: [direction: number]
}>()
const group = ref('Flowers')
const input = ref<HTMLInputElement>()
const error = ref('')
const loading = ref(false)
const selected = computed(() =>
  props.selected === null ? undefined : props.stickers[props.selected],
)
const items = computed(
  () => stickerGroups.find((category) => category.name === group.value)?.items,
)
const sliders = [
  { key: 'x', name: 'Sticker horizontal position', min: 0, max: 100 },
  { key: 'y', name: 'Sticker vertical position', min: 0, max: 100 },
  { key: 'size', name: 'Sticker size', min: 5, max: 55 },
  { key: 'angle', name: 'Sticker rotation', min: -180, max: 180 },
] as const
async function upload(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  error.value = ''
  loading.value = true
  try {
    const { importPhoto, loadPhoto } = await import('~/utils/artwork')
    const source = await importPhoto(file, true)
    const decoded = await loadPhoto(source)
    emit('add', 'image', {
      source,
      aspect: decoded.naturalWidth / decoded.naturalHeight,
    })
  } catch (failure) {
    error.value = (failure as Error).message
  } finally {
    loading.value = false
  }
}
</script>
<template>
  <details class="tool-group" open>
    <summary>Stickers</summary>
    <label
      >Sticker category
      <select v-model="group">
        <option v-for="category in stickerGroups" :key="category.name">
          {{ category.name }}
        </option>
      </select>
    </label>
    <div class="sticker-palette">
      <button
        v-for="item in items"
        :key="item.id"
        class="icon-button"
        :aria-label="'Add ' + item.name"
        :title="item.name"
        :disabled="stickers.length >= 24"
        @click="emit('add', item.id)"
      >
        <span aria-hidden="true">{{ item.glyph }}</span>
      </button>
    </div>
    <input
      ref="input"
      type="file"
      accept="image/png,image/jpeg,image/webp"
      hidden
      @change="upload"
    />
    <button
      class="button secondary wide"
      :disabled="loading || stickers.length >= 24"
      @click="input?.click()"
    >
      <ImagePlus :size="16" />
      {{ loading ? 'Opening sticker…' : 'Upload sticker' }}
    </button>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="stickers.length >= 24" class="field-note">
      This design has 24 stickers. Remove one to add another.
    </p>
    <label v-if="stickers.length"
      >Selected sticker
      <select
        :value="props.selected ?? -1"
        @change="
          emit('select', Number(($event.target as HTMLSelectElement).value))
        "
      >
        <option :value="-1">Choose a sticker</option>
        <option
          v-for="(sticker, index) in stickers"
          :key="index"
          :value="index"
        >
          {{ index + 1 }}. {{ stickerName(sticker.kind) }}
        </option>
      </select>
    </label>
    <div v-if="selected">
      <p class="field-note">
        {{
          selected.photo === undefined
            ? 'On the artwork'
            : 'Anchored to photo ' + (selected.photo + 1)
        }}
      </p>
      <label v-for="slider in sliders" :key="slider.key"
        >{{ slider.name }}
        <input
          type="range"
          :min="slider.min"
          :max="slider.max"
          :value="selected[slider.key]"
          @change="
            emit('edit', {
              [slider.key]: Number(($event.target as HTMLInputElement).value),
            })
          "
        />
      </label>
      <div class="inline-controls">
        <button
          class="icon-button"
          title="Duplicate sticker"
          aria-label="Duplicate sticker"
          :disabled="stickers.length >= 24"
          @click="emit('duplicate')"
        >
          <Copy :size="16" />
        </button>
        <button
          class="icon-button"
          title="Bring sticker forward"
          aria-label="Bring sticker forward"
          :disabled="props.selected === stickers.length - 1"
          @click="emit('layer', 1)"
        >
          <ArrowUp :size="16" />
        </button>
        <button
          class="icon-button"
          title="Send sticker backward"
          aria-label="Send sticker backward"
          :disabled="props.selected === 0"
          @click="emit('layer', -1)"
        >
          <ArrowDown :size="16" />
        </button>
        <button
          class="icon-button"
          title="Delete sticker"
          aria-label="Delete sticker"
          @click="emit('remove')"
        >
          <Trash2 :size="16" />
        </button>
      </div>
    </div>
  </details>
</template>
