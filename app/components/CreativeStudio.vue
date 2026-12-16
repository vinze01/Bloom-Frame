<script setup lang="ts">
import {
  Aperture,
  Camera,
  Download,
  Eye,
  Flower2,
  ImagePlus,
  Redo2,
  Send,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-vue-next'
import { findTemplate, samplePhoto, templates } from '~/data/templates'
import type { StickerKind, Template } from '~/data/templates'
import { filters, importPhoto, makeDraft } from '~/utils/artwork'
import StudioCanvas from './StudioCanvas.vue'
import { defaultCaption, defaultPhoto } from '~/utils/canvas-elements'
import type {
  CaptionStyle,
  PhotoAdjustment,
  Selection,
} from '~/utils/canvas-elements'
import type { Draft } from '~/utils/artwork'
import { readDraft, saveDraft } from '~/utils/drafts'
const props = defineProps<{ group: Template['group'] }>()
const route = useRoute()
const choices = templates.filter((t) => t.group === props.group)
const template = computed(() =>
  findTemplate(draft.value.templateId, props.group),
)
const draft = shallowRef(
  makeDraft(findTemplate(route.query.template, props.group)),
)
const canvas = ref<InstanceType<typeof StudioCanvas>>()
const templatePreview = ref<Template | null>(null)
const sharing = ref(false)
const uploadInput = ref<HTMLInputElement>()
const cameraSlots = ref<number[] | null>(null)
const cameraNeedsReview = computed(() => {
  const slots = cameraSlots.value
  return props.group === 'gift' || (slots?.length === 1 && !!draft.value.photos[slots[0]!])
})
const shareImage = ref('')
const selected = ref<Selection | null>(null)
const stickerIndex = computed(() =>
  selected.value?.type === 'sticker' ? selected.value.index : null,
)
const photoIndex = computed(() =>
  selected.value?.type === 'photo' &&
  selected.value.index < draft.value.count &&
  draft.value.photos[selected.value.index]
    ? selected.value.index
    : null,
)
const photoEditor = ref<HTMLDialogElement>()
const photoEditorOpen = ref(false)
const photoAdjustmentPreview = shallowRef<PhotoAdjustment>()
const canvasDraft = computed(() => {
  const live = photoAdjustmentPreview.value
  const index = photoIndex.value
  if (!live || index === null) return draft.value
  const adjustments = [...(draft.value.adjustments ?? [])]
  adjustments[index] = live
  return { ...draft.value, adjustments }
})
watch(photoIndex, () => {
  photoAdjustmentPreview.value = undefined
  if (photoIndex.value === null) photoEditor.value?.close()
})
const uploadTarget = ref<number | null>(null)
const status = ref('')
const ready = ref(false)
const loading = ref(false)
const painted = ref(false)
const past = shallowRef<Draft[]>([])
const future = shallowRef<Draft[]>([])

const missingPhotoSlots = computed(() =>
  Array.from({ length: draft.value.count }, (_, slot) => slot).filter(
    (slot) => !draft.value.photos[slot],
  ),
)
const hasPhotos = computed(
  () => missingPhotoSlots.value.length < draft.value.count,
)
const filledPhotoCount = computed(
  () => draft.value.count - missingPhotoSlots.value.length,
)
const cameraLabel = computed(() => {
  if (props.group === 'gift') return 'Take a Photo'
  const count = missingPhotoSlots.value.length
  if (!count) return 'All frames filled'
  if (count === draft.value.count) return 'Start camera'
  return count === 1 ? 'Fill 1 empty frame' : 'Fill ' + count + ' empty frames'
})
const dateToday = () => {
  const date = new Date()
  const twoDigits = (value: number) => String(value).padStart(2, '0')
  return [
    date.getFullYear(),
    twoDigits(date.getMonth() + 1),
    twoDigits(date.getDate()),
  ].join('-')
}
const canvasLabel = computed(
  () =>
    'Preview of ' +
    template.value.name +
    ' with ' +
    draft.value.photos.slice(0, draft.value.count).filter(Boolean).length +
    ' photos',
)

let active = true
let editVersion = 0

function change(update: Partial<Draft>) {
  past.value = [...past.value.slice(-19), draft.value]
  future.value = []
  draft.value = { ...draft.value, ...update }
  if (update.caption !== undefined && !update.caption.trim() && selected.value?.type === 'caption')
    selected.value = null
}
function undo() {
  const previous = past.value.at(-1)
  if (!previous) return
  future.value = [draft.value, ...future.value]
  past.value = past.value.slice(0, -1)
  selected.value = null
  draft.value = previous
}
function redo() {
  const next = future.value[0]
  if (!next) return
  past.value = [...past.value, draft.value]
  future.value = future.value.slice(1)
  selected.value = null
  draft.value = next
}
function choose(id: string) {
  const next = findTemplate(id, props.group)
  if (next.id === template.value.id) return
  const { photos, adjustments, recipient, message, reveal, date } = draft.value
  change({
    ...makeDraft(next),
    photos,
    adjustments,
    recipient,
    message,
    reveal,
    date,
  })
  selected.value = null
}
function selectSticker(index: number) {
  selected.value = index < 0 ? null : { type: 'sticker', index }
}
function addSticker(
  kind: StickerKind,
  image?: { source: string; aspect: number },
) {
  if (draft.value.stickers.length >= 24) return
  const index = draft.value.stickers.length
  change({
    stickers: [
      ...draft.value.stickers,
      { kind, x: 50 + (index % 4) * 4, y: 51, size: 17, angle: 0, ...image },
    ],
  })
  selectSticker(index)
}
function duplicateSticker() {
  const index = stickerIndex.value
  const item = index === null ? undefined : draft.value.stickers[index]
  if (!item || draft.value.stickers.length >= 24) return
  const next = Math.min(item.x + 6, 98)
  change({ stickers: [...draft.value.stickers, { ...item, x: next }] })
  selectSticker(draft.value.stickers.length - 1)
}
function removeSticker() {
  change({
    stickers: draft.value.stickers.filter(
      (_, index) => index !== stickerIndex.value,
    ),
  })
  selected.value = null
}
function moveLayer(direction: number) {
  const index = stickerIndex.value
  const stickers = [...draft.value.stickers]
  if (index === null || !stickers[index] || !stickers[index + direction]) return
  const next = index + direction
  ;[stickers[index], stickers[next]] = [stickers[next]!, stickers[index]!]
  change({ stickers })
  selectSticker(next)
}
function setPhoto(slot: number, source: string | null) {
  const photos = [...draft.value.photos]
  const adjustments = [...(draft.value.adjustments ?? [])]
  photos[slot] = source
  adjustments[slot] = undefined
  change({ photos, adjustments })
  selected.value = source ? { type: 'photo', index: slot } : null
}
function editPhoto(patch: Partial<PhotoAdjustment>) {
  photoAdjustmentPreview.value = undefined
  const index = photoIndex.value
  if (index === null) return
  const adjustments = [...(draft.value.adjustments ?? [])]
  adjustments[index] = { ...defaultPhoto, ...adjustments[index], ...patch }
  change({ adjustments })
}
function previewPhoto(patch: Partial<PhotoAdjustment>) {
  const index = photoIndex.value
  if (index === null) return
  photoAdjustmentPreview.value = {
    ...defaultPhoto,
    ...draft.value.adjustments?.[index],
    ...patch,
  }
}
function openPhotoEditor(index: number | null = photoIndex.value) {
  const slot = index ?? draft.value.photos.slice(0, draft.value.count).findIndex(Boolean)
  const dialog = photoEditor.value
  if (!dialog || dialog.open || slot < 0 || !draft.value.photos[slot]) return
  selected.value = { type: 'photo', index: slot }
  dialog.showModal()
  photoEditorOpen.value = true
}
function closePhotoEditor() {
  photoAdjustmentPreview.value = undefined
  photoEditorOpen.value = false
}
function editCaption(patch: Partial<CaptionStyle>) {
  change({
    captionStyle: { ...defaultCaption, ...draft.value.captionStyle, ...patch },
  })
}
function startCamera() {
  const missing = missingPhotoSlots.value
  if (props.group === 'booth') {
    if (missing.length) cameraSlots.value = missing
  } else {
    cameraSlots.value = [missing[0] ?? photoIndex.value ?? 0]
  }
}
function capturePhoto(slot: number, image: string) {
  setPhoto(slot, image)
  // A retry in the open camera dialog should only target frames still pending.
  if (cameraSlots.value)
    cameraSlots.value = cameraSlots.value.filter((pending) => pending !== slot)
}
function cameraUpload() {
  const slot = cameraSlots.value?.length === 1 ? cameraSlots.value[0] : null
  cameraSlots.value = null
  selectUpload(slot ?? null)
}
function selectUpload(slot: number | null = null) {
  uploadTarget.value = slot
  uploadInput.value?.click()
}
async function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  if (!files.length) return
  const target = uploadTarget.value
  loading.value = true
  status.value = ''
  const sourceDraft = draft.value
  try {
    const destination =
      target === null
        ? Array.from({ length: sourceDraft.count }, (_, i) => i).filter(
            (i) => !sourceDraft.photos[i],
          )
        : [target]
    if (!destination.length)
      throw new Error(
        'All photo slots are filled. Choose a slot to replace its photo.',
      )
    const results = await Promise.allSettled(
      files.slice(0, destination.length).map((file) => importPhoto(file)),
    )
    if (!active) return
    const updated = [...draft.value.photos]
    const adjustments = [...(draft.value.adjustments ?? [])]
    let lastSlot: number | undefined
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        lastSlot = destination[index]!
        updated[lastSlot] = result.value
        adjustments[lastSlot] = undefined
      } else status.value = (result.reason as Error).message
    })
    if (lastSlot !== undefined) {
      change({ photos: updated, adjustments })
      selected.value = { type: 'photo', index: lastSlot }
    }
    if (!status.value && files.length > destination.length)
      status.value = 'The remaining photos exceeded the available slots.'
  } catch (error) {
    status.value = (error as Error).message
  } finally {
    loading.value = false
  }
}
function useSample() {
  const missing = missingPhotoSlots.value
  if (!missing.length) return
  const photos = [...draft.value.photos]
  const adjustments = [...(draft.value.adjustments ?? [])]
  for (const slot of missing) {
    photos[slot] = samplePhoto(template.value.photos[slot] ?? slot)
    adjustments[slot] = undefined
  }
  selected.value = null
  change({ photos, adjustments })
}
async function exportImage(format: 'png' | 'jpeg') {
  if (!canvas.value) return
  const snapshot = await canvas.value.snapshot()
  const blob = await new Promise<Blob | null>((resolve) =>
    snapshot.toBlob(resolve, 'image/' + format, 0.95),
  )
  if (!blob) {
    status.value = 'The image could not be exported.'
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download =
    'bloomframe-' + template.value.id + (format === 'png' ? '.png' : '.jpg')
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
async function preview(send = false) {
  if (!canvas.value || sharing.value) return
  sharing.value = true
  try {
    const snapshot = await canvas.value.snapshot()
    for (const quality of [0.9, 0.78, 0.65, 0.5]) {
      const image = snapshot.toDataURL('image/jpeg', quality)
      if (image.length <= 5_592_000) {
        shareImage.value = image
        break
      }
    }
    if (!shareImage.value)
      status.value =
        'This gift exceeds the 4 MB publishing limit. You can still download it.'
    shareFirst.value = send
  } catch {
    status.value = 'The gift could not be prepared. Please try again.'
  } finally {
    sharing.value = false
  }
}
const shareFirst = ref(false)
onMounted(async () => {
  const version = editVersion
  try {
    const saved = await readDraft(props.group)
    if (saved && version === editVersion) {
      draft.value = saved
      if (route.query.template) choose(String(route.query.template))
    }
  } catch {
    status.value = 'Local draft storage is unavailable on this device.'
  }
  ready.value = true
})
watch(
  draft,
  (value) => {
    editVersion++
    if (ready.value || past.value.length)
      void saveDraft(props.group, value).catch(() => {
        status.value =
          'The draft could not be saved locally. Download a copy to keep it.'
      })
  },
  { flush: 'sync' },
)
watch(
  () => route.query.template,
  (id) => {
    if (id) choose(String(id))
  },
)
onBeforeUnmount(() => {
  active = false
})
</script>

<template>
  <section class="shell studio">
    <header class="studio-header">
      <div>
        <p class="eyebrow">
          <component :is="group === 'booth' ? Aperture : Flower2" :size="15" />
          BLOOMFRAME STUDIO
        </p>
        <h1>{{ group === 'booth' ? 'Photobooth' : 'Keepsake Studio' }}</h1>
        <p>
          {{
            group === 'booth'
              ? 'A little film, a few frames, a memory to keep.'
              : 'Photos and paper for someone worth celebrating.'
          }}
        </p>
      </div>
      <div class="inline-controls">
        <button
          class="icon-button"
          aria-label="Undo edit"
          :disabled="!past.length"
          @click="undo"
        >
          <Undo2 :size="18" /></button
        ><button
          class="icon-button"
          aria-label="Redo edit"
          :disabled="!future.length"
          @click="redo"
        >
          <Redo2 :size="18" /></button
        ><button
          class="button secondary"
          :disabled="!painted || !hasPhotos || !!cameraSlots"
          @click="preview(false)"
        >
          <Eye :size="17" /> Preview gift
        </button>
        <button
          class="button primary"
          :disabled="!painted || !hasPhotos || !!cameraSlots || sharing"
          @click="preview(true)"
        >
          <Send :size="16" /> Send This Gift
        </button>
      </div>
    </header>
    <p v-if="status" class="status" role="status">{{ status }}</p>
    <dialog
      ref="photoEditor"
      class="paper-dialog photo-editor"
      aria-labelledby="photo-editor-title"
      @close="closePhotoEditor"
    >
      <div class="photo-editor-content">
        <header class="photo-editor-heading">
          <h2 id="photo-editor-title">Adjust photo {{ (photoIndex ?? 0) + 1 }}</h2>
          <button class="button primary" @click="photoEditor?.close()">Done</button>
        </header>
        <div class="photo-editor-layout">
          <div id="photo-editor-preview" class="photo-editor-preview"></div>
          <PhotoAdjustmentTools
            v-if="photoEditorOpen && photoIndex !== null"
            :value="canvasDraft.adjustments?.[photoIndex] ?? defaultPhoto"
            @preview="previewPhoto"
            @edit="editPhoto"
          />
        </div>
      </div>
    </dialog>
    <div class="studio-grid">
      <aside class="studio-assets">
        <div class="tool-group">
          <h2>Template</h2>
          <label class="sr-only" for="studio-template">Select template</label
          ><select
            id="studio-template"
            :value="draft.templateId"
            @change="choose(($event.target as HTMLSelectElement).value)"
          >
            <option
              v-for="choice in choices"
              :key="choice.id"
              :value="choice.id"
            >
              {{ choice.name }}
            </option>
          </select>
          <button
            class="text-link template-preview-link"
            @click="templatePreview = template"
          >
            Preview template
          </button>
          <label v-if="group === 'booth'"
            >Number of frames<select
              :value="draft.count"
              @change="
                change({
                  count: Number(($event.target as HTMLSelectElement).value),
                })
              "
            >
              <option v-for="n in [2, 3, 4]" :key="n" :value="n">
                {{ n }} photos
              </option>
            </select></label
          >
        </div>
        <div class="tool-group">
          <h2>Photographs</h2>
          <input
            ref="uploadInput"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            hidden
            @change="upload"
          />
          <button
            class="button primary wide"
            :disabled="loading"
            @click="selectUpload()"
          >
            <ImagePlus :size="16" />
            {{ loading ? 'Opening photos…' : 'Upload photos' }}
          </button>
          <button
            class="button secondary wide"
            :disabled="
              !ready ||
              loading ||
              !!cameraSlots ||
              (group === 'booth' && !missingPhotoSlots.length)
            "
            @click="startCamera"
          >
            <Camera :size="16" />
            {{ cameraLabel }}
          </button>
          <p v-if="group === 'booth'" class="frame-progress" role="status">
            {{ filledPhotoCount }} of {{ draft.count }} frames filled
          </p>
          <p
            v-if="group === 'booth' && !missingPhotoSlots.length"
            class="field-note"
          >
            Use the camera icon on a photo to retake it.
          </p>
          <div class="photo-slots">
            <div v-for="n in draft.count" :key="n" class="photo-slot">
              <button
                class="slot-photo"
                :aria-label="
                  (draft.photos[n - 1] ? 'Replace' : 'Add') + ' photo ' + n
                "
                :disabled="loading"
                @click="selectUpload(n - 1)"
              >
                <img
                  v-if="draft.photos[n - 1]"
                  :key="draft.photos[n - 1]!"
                  :src="draft.photos[n - 1]!"
                  alt=""
                /><span v-else>{{ n }}</span>
              </button>
              <div v-if="draft.photos[n - 1]" class="slot-actions">
                <button
                  :aria-label="'Retake photo ' + n"
                  :disabled="!!cameraSlots"
                  @click="cameraSlots = [n - 1]"
                >
                  <Camera :size="13" /></button
                ><button
                  :aria-label="'Adjust photo ' + n"
                  aria-haspopup="dialog"
                  @click="openPhotoEditor(n - 1)"
                >
                  <SlidersHorizontal :size="14" /></button
                ><button
                  :aria-label="'Remove photo ' + n"
                  @click="setPhoto(n - 1, null)"
                >
                  <X :size="14" />
                </button>
              </div>
            </div>
          </div>
          <button
            v-if="missingPhotoSlots.length"
            class="text-link"
            :disabled="loading"
            @click="useSample"
          >
            {{ hasPhotos ? 'Fill empty frames with samples' : 'Try sample photos' }}
          </button>
          <p class="field-note">Your draft stays on this device.</p>
        </div>
      </aside>
      <div class="studio-stage">
        <PhotoCamera
          v-if="cameraSlots"
          :slots="cameraSlots"
          :photos="draft.photos.slice(0, draft.count)"
          :filter="draft.filter"
          :review="cameraNeedsReview"
          @upload="cameraUpload"
          @capture="capturePhoto"
          @close="cameraSlots = null"
        />
        <Teleport to="#photo-editor-preview" :disabled="!photoEditorOpen">
          <StudioCanvas
            ref="canvas"
            v-model:selection="selected"
            :draft="canvasDraft"
            :template="template"
            :label="canvasLabel"
            :photo-only="photoEditorOpen"
            @edit="change"
            @painted="painted = true"
          />
        </Teleport>
        <div class="canvas-toolbar">
          <button
            v-if="hasPhotos"
            class="button secondary"
            aria-haspopup="dialog"
            @click="openPhotoEditor()"
          >
            <SlidersHorizontal :size="16" /> Adjust photo
          </button>
          <button
            class="button primary"
            :disabled="!painted || !hasPhotos || !!cameraSlots"
            @click="exportImage('png')"
          >
            <Download :size="16" /> Download PNG
          </button>
          <button
            class="button secondary"
            :disabled="!painted || !hasPhotos || !!cameraSlots"
            @click="exportImage('jpeg')"
          >
            Download JPEG
          </button>
        </div>
      </div>
      <aside class="studio-settings">
        <StickerTools
          :stickers="draft.stickers"
          :selected="stickerIndex"
          @add="addSticker"
          @select="selectSticker"
          @duplicate="duplicateSticker"
          @layer="moveLayer"
          @remove="removeSticker"
        />
        <div class="tool-group">
          <h2>Paper &amp; film</h2>
          <div class="color-fields">
            <label
              >Paper<input
                type="color"
                :value="draft.paper"
                @change="
                  change({ paper: ($event.target as HTMLInputElement).value })
                " /></label
            ><label
              >Ink / border<input
                type="color"
                :value="draft.ink"
                @change="
                  change({ ink: ($event.target as HTMLInputElement).value })
                "
            /></label>
          </div>
          <label
            >Texture<select
              :value="draft.texture"
              @change="
                change({
                  texture: ($event.target as HTMLSelectElement)
                    .value as Draft['texture'],
                })
              "
            >
              <option value="paper">Paper grain</option>
              <option value="grid">Grid paper</option>
              <option value="dots">Polka dots</option>
              <option value="plain">Smooth</option>
            </select></label
          >
          <label
            >Photo filter<select
              :value="draft.filter"
              @change="
                change({ filter: ($event.target as HTMLSelectElement).value })
              "
            >
              <option
                v-for="filter in filters"
                :key="filter.value"
                :value="filter.value"
              >
                {{ filter.label }}
              </option>
            </select></label
          >
          <label class="check"
            ><input
              type="checkbox"
              :checked="draft.round"
              @change="
                change({ round: ($event.target as HTMLInputElement).checked })
              "
            />
            Rounded photographs</label
          >
          <label class="check"
            ><input
              type="checkbox"
              :checked="draft.border"
              @change="
                change({ border: ($event.target as HTMLInputElement).checked })
              "
            />
            Cream photo mats</label
          >
        </div>
        <details class="tool-group" open>
          <summary>Words &amp; date</summary>
          <label
            ><span id="studio-caption-label">Caption</span
            ><textarea
              aria-labelledby="studio-caption-label"
              maxlength="120"
              rows="2"
              :value="draft.caption"
              @change="
                change({
                  caption: ($event.target as HTMLTextAreaElement).value,
                })
              "
            ></textarea>
          </label>
          <div v-if="draft.caption.trim()" class="caption-actions">
            <button class="text-link" @click="canvas?.focusCaption()">Position caption</button>
            <button class="text-link" @click="change({ caption: '' })">Remove caption</button>
          </div>
          <CaptionTools
            :value="draft.captionStyle ?? defaultCaption"
            :ink="draft.ink"
            @edit="editCaption"
          />
          <label
            >Recipient<input
              maxlength="64"
              :value="draft.recipient"
              placeholder="Their name"
              @change="
                change({ recipient: ($event.target as HTMLInputElement).value })
              "
          /></label>
          <label
            >Date<input
              type="date"
              :value="draft.date"
              @change="
                change({ date: ($event.target as HTMLInputElement).value })
              "
          /></label>
          <button class="text-link" @click="change({ date: dateToday() })">
            Use today’s date
          </button>
          <label
            ><span id="studio-letter-label">Letter</span
            ><textarea
              aria-labelledby="studio-letter-label"
              maxlength="2000"
              :value="draft.message"
              placeholder="Write a little something…"
              @change="
                change({
                  message: ($event.target as HTMLTextAreaElement).value,
                })
              "
            ></textarea>
          </label>
          <label class="check"
            ><input
              type="checkbox"
              :checked="draft.reveal"
              @change="
                change({ reveal: ($event.target as HTMLInputElement).checked })
              "
            />
            Open with an envelope</label
          >
        </details>
      </aside>
    </div>
    <TemplateDialog v-model="templatePreview" />
    <SharePanel
      v-if="shareImage"
      :draft="draft"
      :image="shareImage"
      :send-first="shareFirst"
      @close="shareImage = ''"
    />
  </section>
</template>
