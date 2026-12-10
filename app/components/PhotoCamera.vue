<script setup lang="ts">
import { Camera, RefreshCw, X } from 'lucide-vue-next'
const props = defineProps<{
  slots: number[]
  filter: string
  review?: boolean
}>()
const emit = defineEmits<{
  capture: [slot: number, image: string]
  close: []
  upload: []
}>()
const dialog = ref<HTMLDialogElement>()
const captured = ref<{ slot: number; image: string }>()
const video = ref<HTMLVideoElement>()
const shutter = ref<HTMLElement>()
const usePhotoButton = ref<HTMLButtonElement>()
const takePhotoButton = ref<HTMLButtonElement>()
const shot = ref<{ position: number; total: number; frame: number }>()
const stream = shallowRef<MediaStream>()
const countdown = ref(0)
const busy = ref(false)
const ready = ref(false)
const error = ref('')
const facing = ref<'user' | 'environment'>('user')
let generation = 0
let timeout: ReturnType<typeof setTimeout> | undefined
let finishDelay: (() => void) | undefined
let shutterAnimation: Animation | undefined
function stop() {
  generation++
  shutterAnimation?.cancel()
  shutterAnimation = undefined
  shot.value = undefined
  clearTimeout(timeout)
  finishDelay?.()
  finishDelay = undefined
  stream.value?.getTracks().forEach((track) => track.stop())
  stream.value = undefined
  ready.value = false
  busy.value = false
  countdown.value = 0
}
function delay() {
  return new Promise<void>((resolve) => {
    finishDelay = resolve
    timeout = setTimeout(() => {
      finishDelay = undefined
      resolve()
    }, 1000)
  })
}
async function start() {
  stop()
  const attempt = generation
  error.value = ''
  busy.value = true
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('secure-context')
    const result = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facing.value },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    })
    if (attempt !== generation) {
      result.getTracks().forEach((track) => track.stop())
      return
    }
    stream.value = result
    if (!video.value) {
      stop()
      return
    }
    video.value.srcObject = result
    await video.value.play()
    if (attempt === generation) ready.value = true
    result.getVideoTracks().forEach((track) =>
      track.addEventListener('ended', () => {
        if (attempt === generation) {
          stop()
          error.value = 'The camera stopped. Restart it or upload a photo.'
        }
      }),
    )
  } catch (cause) {
    if (attempt !== generation) return
    stop()
    error.value =
      (cause as Error).name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow it in your browser settings, or upload photos instead.'
        : 'The camera is unavailable. Try a secure connection and check your camera, or upload photos instead.'
  } finally {
    if (attempt === generation) busy.value = false
  }
}
async function switchCamera() {
  facing.value = facing.value === 'user' ? 'environment' : 'user'
  await start()
}
function pulseShutter() {
  const layer = shutter.value
  if (
    !layer?.animate ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  shutterAnimation?.cancel()
  shutterAnimation = layer.animate([{ opacity: 0.8 }, { opacity: 0 }], {
    duration: 210,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  })
  return shutterAnimation.finished.catch(() => undefined)
}
async function capture() {
  if (!ready.value || busy.value || !props.slots.length) return
  const attempt = generation
  const slots = [...props.slots]
  busy.value = true
  error.value = ''
  try {
    for (const [index, slot] of slots.entries()) {
      shot.value = { position: index + 1, total: slots.length, frame: slot + 1 }
      for (countdown.value = 3; countdown.value > 0; countdown.value--) {
        await delay()
        if (attempt !== generation) return
      }
      const frame = video.value
      if (!frame?.videoWidth) throw new Error('Camera frame was unavailable.')
      const canvas = document.createElement('canvas')
      canvas.width = frame.videoWidth
      canvas.height = frame.videoHeight
      const ctx = canvas.getContext('2d')!
      if (facing.value === 'user') {
        ctx.translate(canvas.width, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(frame, 0, 0)
      const image = canvas.toDataURL('image/jpeg', 0.92)
      const shutterSettled = pulseShutter()
      if (props.review) {
        captured.value = { slot, image }
        await nextTick()
        usePhotoButton.value?.focus({ preventScroll: true })
        return
      }
      emit('capture', slot, image)
      if (index === slots.length - 1 && shutterSettled) await shutterSettled
    }
    if (attempt === generation) emit('close')
  } catch {
    error.value =
      'The frame could not be captured. Try again or upload an image.'
  } finally {
    if (attempt === generation) {
      busy.value = false
      countdown.value = 0
      shot.value = undefined
    }
  }
}
async function retake() {
  captured.value = undefined
  await nextTick()
  if (ready.value) takePhotoButton.value?.focus({ preventScroll: true })
}
function accept() {
  if (!captured.value) return
  emit('capture', captured.value.slot, captured.value.image)
  emit('close')
}
onMounted(() => {
  dialog.value?.showModal()
  void start()
})
onBeforeUnmount(stop)
</script>

<template>
  <dialog
    ref="dialog"
    class="paper-dialog camera-dialog"
    aria-label="Camera"
    @close="emit('close')"
  >
    <section class="camera-panel">
      <div class="panel-heading">
        <strong>Live camera</strong
        ><button
          class="icon-button"
          aria-label="Close camera"
          @click="emit('close')"
        >
          <X :size="18" />
        </button>
      </div>
      <div class="camera-frame" :class="{ 'has-review': !!captured }">
        <video
          ref="video"
          autoplay
          muted
          playsinline
          aria-hidden="true"
          :style="{ filter, transform: facing === 'user' ? 'scaleX(-1)' : '' }"
        />
        <Transition name="camera-review">
          <img
            v-if="captured"
            class="camera-result"
            :src="captured.image"
            :style="{ filter }"
            alt="Captured photograph"
          />
        </Transition>
        <div v-if="countdown" class="countdown">
          <div :key="countdown" class="countdown-dial">
            <svg viewBox="0 0 72 72" aria-hidden="true">
              <circle class="countdown-track" cx="36" cy="36" r="31" />
              <circle
                class="countdown-sweep"
                cx="36"
                cy="36"
                r="31"
                pathLength="100"
              />
            </svg>
            <span class="countdown-number" role="status">{{ countdown }}</span>
          </div>
        </div>
        <span v-if="shot" class="camera-shot">
          Frame {{ shot.frame
          }}<template v-if="shot.total > 1">
            · {{ shot.position }} of {{ shot.total }}</template
          >
        </span>
        <span
          ref="shutter"
          class="camera-shutter-pulse"
          aria-hidden="true"
        ></span>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else-if="!ready" role="status">Waiting for camera access…</p>
      <div v-if="captured" class="inline-controls">
        <button ref="usePhotoButton" class="button primary" @click="accept">
          Use photo
        </button>
        <button class="button secondary" @click="retake">Retake</button>
      </div>
      <div v-else class="inline-controls">
        <button v-if="error && !ready" class="button primary" @click="start">
          Retry camera
        </button>
        <button
          v-else
          ref="takePhotoButton"
          class="button primary"
          :disabled="!ready || busy || !slots.length"
          @click="capture"
        >
          <Camera :size="16" />
          {{
            shot
              ? 'Capturing…'
              : slots.length === 1
                ? 'Take photo'
                : 'Take ' + slots.length + ' photos'
          }}
        </button>
        <button class="button secondary" :disabled="busy" @click="switchCamera">
          <RefreshCw :size="16" /> Switch camera
        </button>
        <button v-if="error" class="button secondary" @click="emit('upload')">
          Upload instead
        </button>
      </div>
    </section>
  </dialog>
</template>
