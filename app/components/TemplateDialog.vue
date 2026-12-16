<script setup lang="ts">
import { X } from 'lucide-vue-next'
import type { Template } from '~/data/templates'
const selected = defineModel<Template | null>({ required: true })
const dialog = ref<HTMLDialogElement>()
const titleId = useId()
watch(selected, (value) => {
  const element = dialog.value
  if (value && !element?.open) element?.showModal()
  if (!value && element?.open) element.close()
}, { flush: 'post' })
</script>
<template>
  <dialog
    ref="dialog"
    class="paper-dialog template-dialog"
    :aria-labelledby="titleId"
    @close="selected = null"
    @click.self="dialog?.close()"
  >
    <div v-if="selected" class="template-dialog-body">
      <header class="template-dialog-heading">
        <div>
          <p class="eyebrow">{{ selected.category }}</p>
          <h2 :id="titleId">{{ selected.name }}</h2>
        </div>
        <button
          class="icon-button"
          aria-label="Close template preview"
          @click="dialog?.close()"
        >
          <X :size="20" />
        </button>
      </header>
      <TemplateArt :key="selected.id" :template="selected" preview />
      <div class="template-dialog-copy">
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
