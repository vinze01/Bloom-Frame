<script setup lang="ts">
import { X } from 'lucide-vue-next'
import type { Template } from '~/data/templates'
const selected = defineModel<Template | null>({ required: true })
const dialog = ref<HTMLDialogElement>()
watch(selected, async (value) => {
  await nextTick()
  if (value && !dialog.value?.open) dialog.value?.showModal()
})
</script>
<template>
  <dialog
    ref="dialog"
    class="paper-dialog"
    @close="selected = null"
    @click.self="dialog?.close()"
  >
    <div v-if="selected" class="dialog-body">
      <button
        class="icon-button dialog-close"
        aria-label="Close template preview"
        @click="dialog?.close()"
      >
        <X :size="20" />
      </button>
      <TemplateArt :template="selected" />
      <div class="dialog-copy">
        <p class="eyebrow">{{ selected.category }}</p>
        <h2>{{ selected.name }}</h2>
        <p>{{ selected.description }}</p>
        <NuxtLink
          class="button primary"
          :to="{
            path: selected.group === 'booth' ? '/photobooth' : '/create',
            query: { template: selected.id },
          }"
          @click="dialog?.close()"
          >Use this template</NuxtLink
        >
      </div>
    </div>
  </dialog>
</template>
