<script setup lang="ts">
import {
  artworkSize,
  clamp,
  contains,
  defaultPhoto,
  frameGeometry,
  photoBoxes,
  placeSticker,
  relative,
  stickerGeometry,
} from '~/utils/canvas-elements'
import type { Point, Selection } from '~/utils/canvas-elements'
import type { Template } from '~/data/templates'
import { loadPhoto, renderArtwork } from '~/utils/artwork'
import type { Draft } from '~/utils/artwork'

const props = defineProps<{ draft: Draft; template: Template; label: string }>()
const selection = defineModel<Selection | null>('selection', { required: true })
const emit = defineEmits<{ edit: [patch: Partial<Draft>]; painted: [] }>()
const canvas = ref<HTMLCanvasElement>()
const surface = ref<SVGSVGElement>()
const transient = shallowRef<Partial<Draft> | null>(null)
const current = computed(() =>
  transient.value ? { ...props.draft, ...transient.value } : props.draft,
)
const size = computed(() => artworkSize(current.value, props.template))
const frames = computed(() =>
  photoBoxes(current.value, props.template).map((box) =>
    frameGeometry(box, size.value.width, size.value.height),
  ),
)
const boxes = computed(() =>
  current.value.stickers.map((item) =>
    item.photo === undefined || frames.value[item.photo]
      ? stickerGeometry(item, size.value.width, size.value.height, frames.value)
      : null,
  ),
)
const activeBox = computed(() => {
  const selected = selection.value
  if (!selected) return
  return selected.type === 'photo'
    ? frames.value[selected.index]
    : boxes.value[selected.index]
})
const cache = new Map<string, Promise<HTMLImageElement | null>>()
const pointers = new Map<number, Point>()
type Mode = 'move' | 'resize' | 'rotate'
let gesture:
  | {
      pick: Selection
      start: Point
      box: NonNullable<typeof activeBox.value>
      mode: Mode
      base: Draft
      pinch?: number
    }
  | undefined
let renderVersion = 0
let request = 0
let mounted = false

function readImage(source: string) {
  let result = cache.get(source)
  if (!result) {
    result = loadPhoto(source).catch(() => null)
    cache.set(source, result)
  }
  return result
}
async function draw(
  target: HTMLCanvasElement,
  draft: Draft,
  template: Template,
  scale: number,
  version?: number,
) {
  const stickerSources = draft.stickers.flatMap((sticker) =>
    sticker.source ? [sticker.source] : [],
  )
  const [photos, stickers] = await Promise.all([
    Promise.all(
      draft.photos.map((source) => (source ? readImage(source) : null)),
    ),
    Promise.all(
      stickerSources.map(
        async (source) => [source, await readImage(source)] as const,
      ),
    ),
  ])
  if (version !== undefined && (!mounted || version !== renderVersion))
    return false
  renderArtwork(target, draft, template, photos, scale, new Map(stickers))
  return true
}
function schedulePaint() {
  if (!mounted) return
  const version = ++renderVersion
  cancelAnimationFrame(request)
  request = requestAnimationFrame(async () => {
    if (!canvas.value) return
    if (await draw(canvas.value, current.value, props.template, 1.5, version))
      emit('painted')
  })
}
async function snapshot() {
  await document.fonts.ready
  const target = document.createElement('canvas')
  await draw(target, props.draft, props.template, 3)
  return target
}
defineExpose({ snapshot })
onMounted(async () => {
  mounted = true
  schedulePaint()
  await document.fonts.ready
  schedulePaint()
})
onBeforeUnmount(() => {
  mounted = false
  cancelAnimationFrame(request)
})
watch(current, schedulePaint)
watch(
  () => props.draft,
  (draft) => {
    if (gesture) cancel()
    for (const source of cache.keys()) {
      if (
        !draft.photos.includes(source) &&
        !draft.stickers.some((sticker) => sticker.source === source)
      )
        cache.delete(source)
    }
  },
)

function position(event: PointerEvent): Point {
  const rect = surface.value!.getBoundingClientRect()
  return {
    x: ((event.clientX - rect.left) * size.value.width) / rect.width,
    y: ((event.clientY - rect.top) * size.value.height) / rect.height,
  }
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const direction = (center: Point, p: Point) =>
  (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI
function start(event: PointerEvent, mode: Mode = 'move') {
  if (event.button !== 0 || pointers.size >= 2) return
  const point = position(event)
  if (gesture) {
    if (gesture.pick.type !== 'photo' || pointers.size !== 1) return
    pointers.set(event.pointerId, point)
    const [a, b] = [...pointers.values()] as [Point, Point]
    gesture.pinch = Math.max(1, distance(a, b))
    gesture.base = current.value
    gesture.start = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    surface.value?.setPointerCapture(event.pointerId)
    return
  }
  const index = boxes.value.findLastIndex(
    (box) => !!box && contains(box, point, 5),
  )
  const photo = frames.value.findLastIndex(
    (frame, i) => !!props.draft.photos[i] && contains(frame, point),
  )
  const pick: Selection | null =
    mode !== 'move'
      ? selection.value
      : index >= 0
        ? { type: 'sticker', index }
        : photo >= 0
          ? { type: 'photo', index: photo }
          : null
  selection.value = pick
  if (!pick) return
  const box =
    pick.type === 'sticker' ? boxes.value[pick.index] : frames.value[pick.index]
  if (!box) return
  pointers.set(event.pointerId, point)
  surface.value?.setPointerCapture(event.pointerId)
  gesture = { pick, start: point, box, mode, base: props.draft }
}
function move(event: PointerEvent) {
  if (!gesture || !pointers.has(event.pointerId)) return
  let point = position(event)
  pointers.set(event.pointerId, point)
  const { pick, base, start, box, mode, pinch } = gesture
  let zoom = 1
  if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()] as [Point, Point]
    point = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    zoom = distance(a, b) / pinch
  }
  if (pick.type === 'photo') {
    const original = base.adjustments?.[pick.index] ?? defaultPhoto
    const before = relative(start, box)
    const next = relative(point, box)
    const adjustments = [...(base.adjustments ?? [])]
    adjustments[pick.index] = {
      ...original,
      x: clamp(original.x + ((next.x - before.x) / box.width) * 100, -100, 100),
      y: clamp(
        original.y + ((next.y - before.y) / box.height) * 100,
        -100,
        100,
      ),
      zoom: clamp(original.zoom * zoom, 0.25, 5),
    }
    transient.value = { adjustments }
    return
  }
  const stickers = [...base.stickers]
  const item = stickers[pick.index]
  if (!item) return
  if (mode === 'move') {
    stickers[pick.index] = placeSticker(
      item,
      { x: box.x + point.x - start.x, y: box.y + point.y - start.y },
      size.value.width,
      size.value.height,
      frames.value,
    )
  } else if (mode === 'resize') {
    stickers[pick.index] = {
      ...item,
      size: clamp(
        (item.size * distance(box, point)) / Math.max(1, distance(box, start)),
        5,
        55,
      ),
    }
  } else {
    const angle = item.angle + direction(box, point) - direction(box, start)
    stickers[pick.index] = { ...item, angle: ((angle + 540) % 360) - 180 }
  }
  transient.value = { stickers }
}
function cancel() {
  const captured = [...pointers.keys()]
  gesture = undefined
  transient.value = null
  pointers.clear()
  for (const id of captured) {
    if (surface.value?.hasPointerCapture(id))
      surface.value.releasePointerCapture(id)
  }
}
function finish(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return
  const patch = transient.value
  cancel()
  if (patch) emit('edit', patch)
}
</script>

<template>
  <div class="artwork-surface">
    <canvas
      ref="canvas"
      :aria-label="label"
      role="img"
      :width="size.width"
      :height="size.height"
    ></canvas>
    <svg
      ref="surface"
      class="artwork-interactions"
      :viewBox="'0 0 ' + size.width + ' ' + size.height"
      aria-hidden="true"
      @pointerdown="start($event)"
      @pointermove="move"
      @pointerup="finish"
      @pointercancel="cancel"
      @lostpointercapture="cancel"
    >
      <g
        v-if="activeBox"
        :transform="
          'translate(' +
          activeBox.x +
          ' ' +
          activeBox.y +
          ') rotate(' +
          activeBox.angle +
          ')'
        "
      >
        <rect
          class="artwork-outline"
          :x="-activeBox.width / 2"
          :y="-activeBox.height / 2"
          :width="activeBox.width"
          :height="activeBox.height"
        />
        <template v-if="selection?.type === 'sticker'">
          <circle
            class="artwork-handle artwork-rotate"
            :cx="activeBox.width / 2"
            :cy="-activeBox.height / 2"
            r="8"
            @pointerdown.stop="start($event, 'rotate')"
          />
          <circle
            class="artwork-handle artwork-resize"
            :cx="activeBox.width / 2"
            :cy="activeBox.height / 2"
            r="8"
            @pointerdown.stop="start($event, 'resize')"
          />
        </template>
      </g>
    </svg>
  </div>
</template>
