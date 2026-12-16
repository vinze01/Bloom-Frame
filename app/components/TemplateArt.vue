<script setup lang="ts">
import type { Template } from '~/data/templates'
import { samplePhoto } from '~/data/templates'
import { loadPhoto, makeDraft, renderArtwork } from '~/utils/artwork'
import { artworkSize } from '~/utils/canvas-elements'
const props = defineProps<{ template: Template; preview?: boolean }>()
const mount = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const loaded = ref(false)
let observer: IntersectionObserver | undefined
let generation = 0
async function paint() {
  const id = ++generation
  const template = props.template
  const draft = makeDraft(template)
  const images = await Promise.all(
    template.photos.map((index) =>
      loadPhoto(samplePhoto(index)).catch(() => null),
    ),
  )
  if (id !== generation || !canvas.value) return
  const size = artworkSize(draft, template)
  renderArtwork(
    canvas.value,
    draft,
    template,
    images,
    Math.min(1.35, 900 / Math.max(size.width, size.height)),
  )
  loaded.value = true
}
onMounted(() => {
  if (props.preview) {
    void document.fonts.ready.then(paint)
    return
  }
  if (!mount.value || !('IntersectionObserver' in window)) return void paint()
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      observer?.disconnect()
      void document.fonts.ready.then(paint)
    },
    { rootMargin: '200px' },
  )
  observer.observe(mount.value)
})
watch(
  () => props.template,
  () => {
    loaded.value = false
    void paint()
  },
)
onBeforeUnmount(() => {
  generation++
  observer?.disconnect()
})
</script>

<template>
  <div
    ref="mount"
    class="template-art rendered-template"
    :class="{ 'template-art-preview': preview }"
    :style="{ '--art': template.art }"
    :aria-hidden="preview ? undefined : true"
  >
    <img
      v-if="!preview && !loaded && template.photos.length"
      class="template-loading"
      :src="samplePhoto(template.photos[0]!)"
      alt=""
      loading="lazy"
    />
    <p v-if="preview && !loaded" class="template-art-status" role="status">
      Loading preview…
    </p>
    <canvas
      v-show="loaded"
      ref="canvas"
      :role="preview ? 'img' : undefined"
      :aria-label="preview ? template.name + ' template preview with sample photos' : undefined"
    />
  </div>
</template>
