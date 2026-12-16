<script setup lang="ts">
definePageMeta({ layout: false })
useHead({
  title: 'A little keepsake — Bloomframe',
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    { name: 'referrer', content: 'no-referrer' },
  ],
})
const route = useRoute()
const { data, error } = await useFetch<{
  recipient: string
  message: string
  reveal: boolean
  image: string
}>(() => '/api/keepsakes/' + encodeURIComponent(String(route.params.slug)))
if (error.value) setResponseStatus(error.value.statusCode === 503 ? 503 : 404)
</script>
<template>
  <main id="main" class="shared-page">
    <RecipientGift v-if="data" :key="String(route.params.slug)" v-bind="data">
      <template #brand>
        <NuxtLink class="brand gift-brand" to="/">
          <img src="/bloom.svg" alt="" width="19" height="19" />
          Bloomframe<span>.</span>
        </NuxtLink>
      </template>
    </RecipientGift>
    <section v-else class="recipient-gift">
      <h2>This keepsake is unavailable.</h2>
      <p>The link may have expired or the creator may have deleted it.</p>
      <NuxtLink to="/" class="button secondary">Visit Bloomframe</NuxtLink>
    </section>
  </main>
</template>
