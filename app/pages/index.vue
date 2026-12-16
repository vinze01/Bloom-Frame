<script setup lang="ts">
import {
  Aperture,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Flower2,
  HeartHandshake,
  ImagePlus,
  Layers3,
  Mail,
  Sparkles,
  X,
} from 'lucide-vue-next'
import { findTemplate, samplePhoto, templates } from '~/data/templates'
import type { Template } from '~/data/templates'
import { loadPhoto, makeDraft, renderArtwork } from '~/utils/artwork'
const selected = ref<Template | null>(null)
const demo = ref(false)
const giftDemo = ref<HTMLDialogElement>()
const showGiftDemo = ref(false)
const demoTemplate = findTemplate('thank-you-for-being-here', 'gift')
const demoPhoto = samplePhoto(demoTemplate.photos[0]!)
const giftDemoImage = ref(demoPhoto)
let preparingGiftDemo = false
async function openGiftDemo() {
  giftDemo.value?.showModal()
  showGiftDemo.value = true
  if (preparingGiftDemo || giftDemoImage.value !== demoPhoto) return
  preparingGiftDemo = true
  try {
    const [photo] = await Promise.all([loadPhoto(demoPhoto), document.fonts.ready])
    const canvas = document.createElement('canvas')
    renderArtwork(canvas, makeDraft(demoTemplate), demoTemplate, [photo], 1)
    giftDemoImage.value = canvas.toDataURL('image/jpeg', 0.9)
  } catch {
    // Keep the sample photograph available if the canvas cannot be rendered.
  } finally {
    preparingGiftDemo = false
  }
}
const demoFrames = [
  { photo: 0, description: 'Two friends laughing outdoors' },
  { photo: 5, description: 'Friends laughing over a book in the park' },
]
const features = [
  {
    name: 'Photobooth',
    description: 'Capture a few frames and make a vintage photo strip.',
    icon: Camera,
    to: '/photobooth',
    color: 'pink',
  },
  {
    name: 'Keepsake Studio',
    description: 'Make a scrapbook page, a little letter, or a gift.',
    icon: Mail,
    to: '/create',
    color: 'lilac',
  },
  {
    name: 'Template Gallery',
    description: 'Find a design that feels right for your memory.',
    icon: Layers3,
    to: '/templates',
    color: 'green',
  },
]
</script>

<template>
  <section class="hero shell">
    <div class="hero-copy">
      <div class="hero-label">
        <Flower2 :size="15" /> THE LITTLE MEMORY STUDIO
      </div>
      <h1>Little moments,<br />made into<br /><em>keepsakes.</em></h1>
      <p>
        A cozy photobooth and creative studio for the photos, notes, and little
        things you want to keep close.
      </p>
      <div class="hero-actions">
        <NuxtLink class="button primary" to="/create"
          ><Sparkles :size="17" /> Start Creating
          <ArrowRight :size="17" /></NuxtLink
        ><NuxtLink class="button secondary" to="/templates"
          >Explore Templates</NuxtLink
        >
      </div>
      <div class="hero-note">
        <span></span> Free to create · No account needed
      </div>
    </div>
    <div
      class="hero-art"
      aria-label="A sample photobooth strip and botanical keepsake titled In full bloom"
    >
      <div class="hero-orbits" aria-hidden="true">
        <div class="orbit orbit-one"></div>
        <div class="orbit orbit-two"></div>
      </div>
      <span class="hero-spark spark-one">✧</span
      ><span class="hero-spark spark-two">✦</span
      ><span class="hero-spark spark-three">✦</span>
      <div class="art-postcard">
        <div class="card-inner">
          <p>A LITTLE NOTE FOR YOU</p>
          <img :src="samplePhoto(2)" alt="" fetchpriority="high" /><strong
            >In full bloom</strong
          ><span>with love, always ♡</span>
        </div>
        <span class="postcard-flower">✿</span>
      </div>
      <div class="hero-strip">
        <div class="strip-tape"></div>
        <div class="strip-head">
          <Aperture :size="13" /> BLOOMFRAME PHOTOBOOTH
        </div>
        <img
          v-for="n in [0, 3, 5]"
          :key="n"
          :src="samplePhoto(n)"
          alt=""
          fetchpriority="high"
        />
        <div class="strip-foot">The good old days <span>♡</span></div>
      </div>
      <span class="art-caption">MADE IN BLOOMFRAME <span>✿</span></span>
    </div>
  </section>

  <section class="quick-links">
    <div class="shell quick-grid">
      <NuxtLink
        v-for="feature in features"
        :key="feature.to"
        :to="feature.to"
        class="quick-link"
      >
        <span class="feature-icon" :class="feature.color"
          ><component :is="feature.icon" :size="21" :stroke-width="1.5"
        /></span>
        <span
          ><strong>{{ feature.name }}</strong
          ><small>{{ feature.description }}</small></span
        >
        <ArrowUpRight class="quick-arrow" :size="17" :stroke-width="1.4" />
      </NuxtLink>
    </div>
  </section>

  <section class="shell section home-gallery">
    <div class="section-top">
      <div>
        <p class="eyebrow"><span>✿</span> THE TEMPLATE SHOP</p>
        <h2>Find your little thing.</h2>
        <p>Start with a design you love and make it yours.</p>
      </div>
      <NuxtLink to="/templates" class="text-link"
        >View all templates <ArrowUpRight :size="16"
      /></NuxtLink>
    </div>
    <div class="template-grid">
      <TemplateCard
        v-for="template in templates.slice(0, 4)"
        :key="template.id"
        :template="template"
        @preview="selected = $event"
      />
    </div>
  </section>

  <section class="demo-section">
    <div class="shell demo-grid">
      <div class="demo-photo">
        <img
          v-for="(frame, index) in demoFrames"
          :key="frame.photo"
          :src="samplePhoto(frame.photo)"
          :alt="frame.description"
          :aria-hidden="index !== Number(demo)"
          :class="{ 'is-current': index === Number(demo) }"
          loading="lazy"
        />
        <div class="demo-overlay">
          <Aperture :size="22" />
          <span>{{ demo ? 'FRAME 02' : 'FRAME 01' }}</span
          ><button
            class="shutter"
            :aria-label="
              demo ? 'Show first sample frame' : 'Show next sample frame'
            "
            @click="demo = !demo"
          ></button>
        </div>
      </div>
      <div>
        <p class="eyebrow"><Camera :size="16" /> THE PHOTOBOOTH</p>
        <h2>Get in the frame.</h2>
        <p>
          Go classic with a film strip or put your favorite faces in a contact
          sheet. Use your camera or bring the photos you already love.
        </p>
        <NuxtLink to="/photobooth" class="button primary"
          ><Camera :size="17" /> Open Photobooth</NuxtLink
        >
      </div>
    </div>
  </section>

  <section class="shell section how" id="how-it-works">
    <p class="eyebrow"><Flower2 :size="16" /> HOW IT WORKS</p>
    <h2>From a moment to a keepsake.</h2>
    <div class="steps">
      <div>
        <ImagePlus />
        <h3>Pick your pictures.</h3>
        <p>
          Take fresh photos in the booth or choose favorites from your camera
          roll.
        </p>
      </div>
      <div>
        <Sparkles />
        <h3>Make it yours.</h3>
        <p>
          Choose your paper, set the mood with a filter, and leave a note in
          your own words.
        </p>
      </div>
      <div>
        <HeartHandshake />
        <h3>Give it to someone.</h3>
        <p>
          Download a print-ready image or publish a little gift they can open
          from a link.
        </p>
        <button class="text-link" @click="openGiftDemo">
          Open a sample gift <ArrowRight :size="15" />
        </button>
      </div>
    </div>
  </section>
  <dialog
    ref="giftDemo"
    class="paper-dialog share-dialog sample-gift-dialog"
    aria-label="Sample keepsake"
    @close="showGiftDemo = false"
  >
    <div class="panel-heading">
      <strong>Sample keepsake</strong>
      <button
        class="icon-button"
        aria-label="Close sample keepsake"
        @click="giftDemo?.close()"
      >
        <X :size="18" />
      </button>
    </div>
    <RecipientGift
      v-if="showGiftDemo"
      recipient=""
      message="Here’s to more afternoons like this one."
      :image="giftDemoImage"
      reveal
      preview
    />
  </dialog>
  <TemplateDialog v-model="selected" />
</template>
