<script setup lang="ts">
import { Move, RotateCw, Scaling, Trash2 } from 'lucide-vue-next'
import {
  artworkSize,
  clamp,
  contains,
  defaultCaption,
  defaultPhoto,
  frameGeometry,
  photoBoxes,
  placeSticker,
  relative,
  rotate,
  stickerGeometry,
} from '~/utils/canvas-elements'
import type { Point, Selection } from '~/utils/canvas-elements'
import type { Template } from '~/data/templates'
import { loadPhoto, renderArtwork } from '~/utils/artwork'
import type { Draft } from '~/utils/artwork'

const props = defineProps<{
  draft: Draft
  template: Template
  label: string
  photoOnly?: boolean
}>()
const selection = defineModel<Selection | null>('selection', { required: true })
const emit = defineEmits<{ edit: [patch: Partial<Draft>]; painted: [] }>()
const canvas = ref<HTMLCanvasElement>()
const surface = ref<SVGSVGElement>()
const captionControl = ref<HTMLButtonElement>()
const caption = shallowRef<ReturnType<typeof renderArtwork>>()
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
  if (selected.type === 'caption')
    return current.value.caption.trim() ? caption.value?.box : undefined
  return selected.type === 'photo'
    ? frames.value[selected.index]
    : boxes.value[selected.index]
})
const stickerControls = computed(() => {
  const box = activeBox.value
  if (props.photoOnly || selection.value?.type !== 'sticker' || !box) return
  const corner = rotate({ x: box.width / 2, y: box.height / 2 }, box.angle)
  const other = rotate({ x: box.width / 2, y: -box.height / 2 }, box.angle)
  const right = Math.max(Math.abs(corner.x), Math.abs(other.x))
  const bottom = Math.max(Math.abs(corner.y), Math.abs(other.y))
  const toPercent = (x: number, y: number) => ({
    '--grip-x': (x * 100) / size.value.width + '%',
    '--grip-y': (y * 100) / size.value.height + '%',
  })
  return {
    move: toPercent(box.x, box.y),
    rotate: toPercent(box.x, box.y - bottom),
    resize: toPercent(box.x + right, box.y + bottom),
  }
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
      caption?: ReturnType<typeof renderArtwork>
      pinch?: number
    }
  | undefined
let renderVersion = 0
let request = 0
let mounted = false
const arrowDirections: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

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
  const bounds = renderArtwork(target, draft, template, photos, scale, new Map(stickers))
  if (version !== undefined) caption.value = bounds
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
async function focusCaption() {
  selection.value = { type: 'caption' }
  await nextTick()
  captionControl.value?.focus()
}
defineExpose({ snapshot, focusCaption })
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
function start(event: PointerEvent, mode: Mode = 'move', useSelection = false) {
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
  const index = props.photoOnly
    ? -1
    : boxes.value.findLastIndex((box) => !!box && contains(box, point, 5))
  const photo = frames.value.findLastIndex(
    (frame, i) => !!props.draft.photos[i] && contains(frame, point),
  )
  const hitCaption = !props.photoOnly && props.draft.caption.trim() &&
    caption.value && contains(caption.value.box, point, 8)
  const pick: Selection | null =
    useSelection
      ? selection.value
      : index >= 0
        ? { type: 'sticker', index }
        : hitCaption
          ? { type: 'caption' }
          : photo >= 0
            ? { type: 'photo', index: photo }
            : null
  if (pick || !props.photoOnly) selection.value = pick
  if (!pick) return
  const box = activeBox.value
  if (!box) return
  pointers.set(event.pointerId, point)
  surface.value?.setPointerCapture(event.pointerId)
  gesture = { pick, start: point, box, mode, base: props.draft, caption: caption.value }
}
function moveCaption(anchor: NonNullable<typeof caption.value>, dx: number, dy: number) {
  const { width, height } = size.value
  return {
    ...defaultCaption,
    ...props.draft.captionStyle,
    x: clamp((anchor.x + dx) / width * 100, 0, 100),
    y: clamp((anchor.baseline + dy - height + 61) / height * 100, -100, 100),
  }
}
function captionKeys(event: KeyboardEvent) {
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    emit('edit', { caption: '' })
    return
  }
  const delta = arrowDirections[event.key]
  if (!delta || !caption.value) return
  event.preventDefault()
  const step = event.shiftKey ? 10 : 2
  emit('edit', { captionStyle: moveCaption(caption.value, delta.x * step, delta.y * step) })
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
  if (pick.type === 'caption' && gesture.caption) {
    transient.value = {
      captionStyle: moveCaption(gesture.caption, point.x - start.x, point.y - start.y),
    }
    return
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
  if (pick.type !== 'sticker') return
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
function nudgeSticker(event: KeyboardEvent, mode: Mode) {
  const delta = arrowDirections[event.key]
  const pick = selection.value
  const box = activeBox.value
  if (!delta || gesture || !box || pick?.type !== 'sticker') return
  const stickers = [...props.draft.stickers]
  const sticker = stickers[pick.index]
  if (!sticker) return
  event.preventDefault()
  const step = event.shiftKey ? 5 : 1
  const direction = delta.x - delta.y
  if (mode === 'move') {
    stickers[pick.index] = placeSticker(
      sticker,
      { x: box.x + delta.x * step, y: box.y + delta.y * step },
      size.value.width,
      size.value.height,
      frames.value,
    )
  } else if (mode === 'resize') {
    stickers[pick.index] = { ...sticker, size: clamp(sticker.size + direction * step, 5, 55) }
  } else {
    stickers[pick.index] = { ...sticker, angle: ((sticker.angle + direction * step + 540) % 360) - 180 }
  }
  emit('edit', { stickers })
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
      </g>
    </svg>
    <template v-if="selection?.type === 'caption' && activeBox && !photoOnly">
      <button
        ref="captionControl"
        type="button"
        class="sticker-grip sticker-grip-move"
        :style="{ '--grip-x': activeBox.x / size.width * 100 + '%', '--grip-y': activeBox.y / size.height * 100 + '%' }"
        aria-label="Move caption with arrow keys. Press Delete to remove."
        @keydown="captionKeys"
      >
        <Move :size="15" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="sticker-grip caption-delete-grip"
        :style="{ '--grip-x': (activeBox.x + activeBox.width / 2) / size.width * 100 + '%', '--grip-y': activeBox.y / size.height * 100 + '%' }"
        aria-label="Delete caption from artwork"
        title="Delete caption"
        @click="emit('edit', { caption: '' })"
      >
        <Trash2 :size="15" aria-hidden="true" />
      </button>
    </template>
    <template v-if="stickerControls">
      <p class="sr-only" id="sticker-keyboard-help">
        Use the arrow keys to adjust the sticker. Hold Shift for larger steps.
      </p>
      <button
        type="button"
        class="sticker-grip sticker-grip-move"
        :style="stickerControls.move"
        aria-label="Move sticker"
        aria-describedby="sticker-keyboard-help"
        @keydown="nudgeSticker($event, 'move')"
      >
        <Move :size="15" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="sticker-grip sticker-grip-rotate"
        :style="stickerControls.rotate"
        aria-label="Rotate sticker"
        aria-describedby="sticker-keyboard-help"
        title="Drag to rotate"
        @pointerdown="start($event, 'rotate', true)"
        @keydown="nudgeSticker($event, 'rotate')"
      >
        <RotateCw :size="15" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="sticker-grip sticker-grip-resize"
        :style="stickerControls.resize"
        aria-label="Resize sticker"
        aria-describedby="sticker-keyboard-help"
        title="Drag to resize"
        @pointerdown="start($event, 'resize', true)"
        @keydown="nudgeSticker($event, 'resize')"
      >
        <Scaling :size="15" aria-hidden="true" />
      </button>
    </template>
  </div>
</template>
