<script setup lang="ts">
const config = useRuntimeConfig()
const code = ref('')
const confirmed = ref(false)
const busy = ref(false)
const status = ref('')
async function remove() {
  const match = code.value
    .trim()
    .match(/^([A-Za-z0-9_-]{24})\.([A-Za-z0-9_-]{43})$/)
  if (!match) {
    status.value = 'Enter the full management code from your published gift.'
    return
  }
  busy.value = true
  try {
    await $fetch('/api/keepsakes/' + match[1], {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + match[2] },
    })
    status.value = 'Your published keepsake was deleted.'
    code.value = ''
    confirmed.value = false
  } catch {
    status.value =
      'This gift could not be deleted. Check your management code and try again.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="shell section policy">
    <p class="eyebrow">BLOOMFRAME</p>
    <h1>Support</h1>
    <h2>Camera trouble?</h2>
    <p>
      Allow camera access in your browser settings, close other apps that are
      using it, or upload a photo from your device.
    </p>
    <h2>Where is my draft?</h2>
    <p>
      Drafts are saved in the browser that created them. Use Download PNG or
      Download JPEG to keep a copy elsewhere.
    </p>
    <h2>Restore Ad-Free</h2>
    <p>
      Enter your purchase recovery code on the
      <NuxtLink to="/pricing" class="text-link">Ad-Free page</NuxtLink>.
    </p>
    <form class="restore-form" @submit.prevent="remove">
      <h2>Delete a published gift</h2>
      <label
        >Private management code<input
          v-model="code"
          required
          type="text"
          autocomplete="off"
          spellcheck="false" /></label
      ><label class="check"
        ><input v-model="confirmed" type="checkbox" /> Delete this gift and
        disable its link</label
      ><button class="button secondary" :disabled="busy || !confirmed">
        Delete published gift
      </button>
      <p v-if="status" class="status" role="status">{{ status }}</p>
    </form>
    <a
      v-if="config.public.supportEmail"
      :href="'mailto:' + config.public.supportEmail"
      class="text-link"
      >Email support</a
    >
  </section>
</template>
