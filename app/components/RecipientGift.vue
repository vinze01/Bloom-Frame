<script setup lang="ts">
import { Download, Flower2, MailOpen, RotateCcw } from 'lucide-vue-next'

const props = defineProps<{
  recipient: string
  message: string
  image: string
  reveal: boolean
  preview?: boolean
}>()

const phase = ref<'sealed' | 'opening' | 'opened'>(
  props.reveal ? 'sealed' : 'opened',
)
const heading = ref<HTMLElement>()
const paper = ref<HTMLElement>()
const artwork = ref<HTMLImageElement>()
const imageState = ref<'loading' | 'ready' | 'error'>('loading')
const imageAttempt = ref(0)
const hasImageHandoff = ref(false)
let imageHandoff: Animation | undefined
const openButton = ref<HTMLButtonElement>()
const ready = ref(false)
const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
let openingFallback: ReturnType<typeof setTimeout> | undefined

function clearOpeningFallback() {
  clearTimeout(openingFallback)
  openingFallback = undefined
}

async function revealGift() {
  if (phase.value !== 'opening') return
  clearOpeningFallback()
  const image = artwork.value
  const from =
    !reducedMotion() &&
    image?.complete &&
    image.naturalWidth &&
    typeof image.animate === 'function'
      ? paper.value?.getBoundingClientRect()
      : undefined
  hasImageHandoff.value = Boolean(from?.width)
  phase.value = 'opened'
  await nextTick()
  if (hasImageHandoff.value && from && image && image === artwork.value) {
    const to = image.getBoundingClientRect()
    if (to.width && to.height) {
      const scale = Math.max(
        0.18,
        Math.min(0.9, from.width / to.width, from.height / to.height),
      )
      const x = from.x + from.width / 2 - (to.x + to.width / 2)
      const y = from.y + from.height / 2 - (to.y + to.height / 2)
      imageHandoff = image.animate(
        [
          {
            opacity: 0.18,
            transform:
              'translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')',
          },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
    } else {
      hasImageHandoff.value = false
    }
  }
  heading.value?.focus()
}

function resetMotion() {
  clearOpeningFallback()
  imageHandoff?.cancel()
  imageHandoff = undefined
  hasImageHandoff.value = false
}
function open() {
  if (phase.value !== 'sealed') return
  phase.value = 'opening'
  if (reducedMotion()) {
    void revealGift()
    return
  }
  // Keep the gift accessible if the animation is interrupted or CSS fails to load.
  openingFallback = setTimeout(revealGift, 1100)
}

async function replay() {
  resetMotion()
  phase.value = 'sealed'
  await nextTick()
  openButton.value?.focus({ preventScroll: true })
}

watch(
  () => props.reveal,
  (value) => {
    resetMotion()
    phase.value = value ? 'sealed' : 'opened'
  },
)
watch(() => props.image, () => {
  imageState.value = 'loading'
})

function retryImage() {
  imageState.value = 'loading'
  imageAttempt.value++
}

onMounted(() => {
  ready.value = true
  if (artwork.value?.complete)
    imageState.value = artwork.value.naturalWidth ? 'ready' : 'error'
})
onBeforeUnmount(resetMotion)
</script>

<template>
  <div class="recipient-gift" :data-phase="phase">
    <p v-if="preview" class="eyebrow gift-preview-label">Recipient preview</p>
    <slot name="brand">
      <Flower2 class="gift-bloom" :size="29" aria-hidden="true" />
    </slot>
    <h2 ref="heading" class="gift-heading" tabindex="-1">
      {{ recipient ? 'For ' + recipient : 'A little keepsake' }}
    </h2>
    <template v-if="phase !== 'opened'">
      <div class="envelope-scene" aria-hidden="true">
        <div class="envelope">
          <div class="envelope-flap"></div>
          <div
            ref="paper"
            class="envelope-paper"
            @animationend.self="revealGift"
            @animationcancel.self="revealGift"
          >
            <img src="/bloom.svg" alt="" width="30" height="30" />
            <span></span><span></span>
          </div>
          <div class="envelope-pocket"></div>
          <div class="envelope-seal">
            <img src="/bloom.svg" alt="" width="24" height="24" />
          </div>
          <span v-for="petal in 6" :key="petal" class="envelope-petal"></span>
        </div>
      </div>
      <button
        ref="openButton"
        class="button primary gift-open-button"
        :disabled="!ready"
        :aria-disabled="phase === 'opening'"
        @click="open"
      >
        <MailOpen :size="17" />
        {{ phase === 'opening' ? 'Opening…' : 'Open your keepsake' }}
      </button>
    </template>
    <div
      v-show="phase === 'opened'"
      class="gift-reveal"
      :class="{ 'gift-reveal-animated': reveal && phase === 'opened' }"
    >
      <img
        ref="artwork"
        v-show="imageState !== 'error'"
        :key="image + imageAttempt"
        class="gift-image"
        :class="{ 'gift-image-handoff': hasImageHandoff }"
        :src="image"
        decoding="async"
        alt="The finished Bloomframe photo keepsake"
        @load="imageState = 'ready'"
        @error="imageState = 'error'"
      />
      <p v-if="imageState === 'loading'" class="gift-image-status" role="status">
        Loading your keepsake image…
      </p>
      <div v-else-if="imageState === 'error'" class="gift-image-status">
        <p role="status">The keepsake image couldn’t load.</p>
        <button class="button secondary" @click="retryImage">Retry image</button>
      </div>
      <p v-if="message" class="gift-message">{{ message }}</p>
      <div class="inline-controls">
        <button v-if="reveal" class="button secondary" @click="replay">
          <RotateCcw :size="15" /> Replay opening
        </button>
        <a
          v-if="!preview && imageState === 'ready'"
          class="button secondary"
          :href="image"
          download="bloomframe-keepsake.jpg"
        >
          <Download :size="16" /> Save image
        </a>
      </div>
    </div>
  </div>
</template>
