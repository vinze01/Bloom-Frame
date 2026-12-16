<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
import type { Template } from '~/data/templates'
defineProps<{ template: Template }>()
defineEmits<{ preview: [template: Template] }>()
</script>
<template>
  <button class="template-card" aria-haspopup="dialog" @click="$emit('preview', template)">
    <TemplateArt :template="template" />
    <span class="template-meta"
      ><span
        ><strong>{{ template.name }}</strong
        ><small>{{ template.category }}</small></span
      ><ArrowUpRight :size="19" :stroke-width="1.4"
    /></span>
  </button>
</template>
