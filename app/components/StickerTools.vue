<script setup lang="ts">
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ImagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-vue-next'
import { stickerGroups, stickerName } from '~/data/stickers'
import type { Sticker, StickerKind } from '~/data/templates'
const props = defineProps<{ stickers: Sticker[]; selected: number | null }>()
const emit = defineEmits<{
  add: [kind: StickerKind, image?: { source: string; aspect: number }]
  select: [index: number]
  duplicate: []
  remove: []
  layer: [direction: number]
}>()
const gallery = ref<HTMLDialogElement>()
const results = ref<HTMLElement>()
const group = ref('All')
const search = ref('')
const input = ref<HTMLInputElement>()
const error = ref('')
const loading = ref(false)
let gallerySession = 0
const selected = computed(() =>
  props.selected === null ? undefined : props.stickers[props.selected],
)
const categories = ['All', ...stickerGroups.map((category) => category.name)]
const filteredGroups = computed(() => {
  const term = search.value.trim().toLowerCase()
  return stickerGroups
    .filter((category) => group.value === 'All' || category.name === group.value)
    .map((category) => ({
      name: category.name,
      items: category.items.filter((item) =>
        `${item.name} ${item.id} ${category.name} ${item.glyph}`.toLowerCase().includes(term),
      ),
    }))
    .filter((category) => category.items.length)
})
const resultCount = computed(() =>
  filteredGroups.value.reduce((total, category) => total + category.items.length, 0),
)
const atLimit = computed(() => props.stickers.length >= 24)
watch([group, search], () => {
  if (results.value) results.value.scrollTop = 0
})
function openGallery() {
  gallerySession++
  group.value = 'All'
  search.value = ''
  error.value = ''
  if (results.value) results.value.scrollTop = 0
  gallery.value?.showModal()
}
function addSticker(kind: StickerKind, image?: { source: string; aspect: number }) {
  if (atLimit.value) return
  emit('add', kind, image)
  gallery.value?.close()
}
async function upload(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  const session = gallerySession
  error.value = ''
  loading.value = true
  try {
    const { importPhoto, loadPhoto } = await import('~/utils/artwork')
    const source = await importPhoto(file, true)
    const decoded = await loadPhoto(source)
    if (!gallery.value?.open || session !== gallerySession) return
    addSticker('image', {
      source,
      aspect: decoded.naturalWidth / decoded.naturalHeight,
    })
  } catch (failure) {
    if (gallery.value?.open && session === gallerySession)
      error.value = (failure as Error).message
  } finally {
    loading.value = false
  }
}
</script>
<template>
  <details class="tool-group" open>
    <summary>Stickers</summary>
    <button class="button secondary wide" aria-haspopup="dialog" @click="openGallery">
      <Plus :size="16" /> Add Sticker
    </button>
    <dialog
      ref="gallery"
      class="paper-dialog sticker-gallery"
      aria-labelledby="sticker-gallery-title"
    >
      <div class="sticker-gallery-inner">
        <header class="sticker-gallery-header">
          <div class="sticker-gallery-heading">
            <h2 id="sticker-gallery-title">Add a sticker</h2>
            <button class="icon-button" aria-label="Close sticker gallery" @click="gallery?.close()">
              <X :size="18" />
            </button>
          </div>
          <div class="sticker-gallery-actions">
            <label class="sticker-search">
              <Search :size="16" aria-hidden="true" />
              <input v-model="search" type="search" aria-label="Search stickers" placeholder="Search" />
            </label>
            <input
              ref="input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              @change="upload"
            />
            <button class="button secondary" :disabled="loading || atLimit" @click="input?.click()">
              <ImagePlus :size="16" />
              {{ loading ? 'Opening…' : 'Upload sticker' }}
            </button>
          </div>
          <div class="sticker-filters" role="group" aria-label="Sticker category">
            <button
              v-for="category in categories"
              :key="category"
              :aria-pressed="category === group"
              @click="group = category"
            >
              {{ category }}
            </button>
          </div>
          <p v-if="error" class="field-note" role="alert">{{ error }}</p>
          <p v-if="atLimit" class="field-note" role="status">
            This design has 24 stickers. Remove one to add another.
          </p>
          <p class="sr-only" role="status">{{ resultCount }} stickers found</p>
        </header>
        <div ref="results" class="sticker-gallery-results">
          <p v-if="!resultCount" class="sticker-empty">No matching stickers. Try a different search or category.</p>
          <section v-for="category in filteredGroups" :key="category.name" class="sticker-gallery-section">
            <h3>{{ category.name }}</h3>
            <div class="sticker-gallery-grid">
              <button
                v-for="item in category.items"
                :key="item.id"
                class="sticker-card"
                :aria-label="'Add ' + item.name"
                :disabled="atLimit"
                @click="addSticker(item.id)"
              >
                <span class="sticker-card-glyph" aria-hidden="true">{{ item.glyph }}</span>
                <span>{{ item.name }}</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </dialog>
    <p v-if="atLimit" class="field-note">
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
