<script setup lang="ts">
import { templates } from '~/data/templates'
import type { Template } from '~/data/templates'
defineProps<{ inspiration?: boolean }>()
const selected = ref<Template | null>(null)
const filter = ref('All')
const categories = ['All', ...new Set(templates.map((t) => t.category))]
const shown = computed(() =>
  filter.value === 'All'
    ? templates
    : templates.filter((t) => t.category === filter.value),
)
</script>

<template>
  <section class="shell section gallery-page">
    <p class="eyebrow">
      ✿ {{ inspiration ? 'THE INSPIRATION GALLERY' : 'THE TEMPLATE SHOP' }}
    </p>
    <h1>
      {{
        inspiration ? 'Little things worth keeping.' : 'Find your little thing.'
      }}
    </h1>
    <p>
      {{
        inspiration
          ? 'A few ways to celebrate a birthday, remember a trip, or tell someone you’re thinking of them.'
          : 'A small collection of photo strips, paper keepsakes, and letters to make your own.'
      }}
    </p>
    <div class="filters" aria-label="Template categories">
      <button
        v-for="category in categories"
        :key="category"
        :aria-pressed="filter === category"
        @click="filter = category"
      >
        {{ category }}
      </button>
    </div>
    <div class="template-grid">
      <TemplateCard
        v-for="template in shown"
        :key="template.id"
        :template="template"
        @preview="selected = $event"
      />
    </div>
    <div v-if="inspiration" class="inspiration-notes">
      <article>
        <h2>A letter for an ordinary day</h2>
        <p>
          Pick a photograph that carries a story only the two of you know. Write
          about the detail you’d otherwise forget, like the rain, the song on
          the radio, or the last slice of cake.
        </p>
      </article>
      <article>
        <h2>A photo strip with a rhythm</h2>
        <p>
          Try a wide shot, a close-up, and something unexpected. Repeating the
          same light or color across the set makes three different moments feel
          like they belong together.
        </p>
      </article>
    </div>
    <AdSlot v-if="inspiration" placement="journal" />
    <TemplateDialog v-model="selected" />
  </section>
</template>
