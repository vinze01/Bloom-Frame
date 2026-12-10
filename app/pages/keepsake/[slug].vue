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
    <NuxtLink class="brand" to="/"
      ><img src="/bloom.svg" alt="" width="25" height="25" /> Bloomframe<span
        >.</span
      ></NuxtLink
    >
    <RecipientGift v-if="data" v-bind="data" />
    <section v-else class="recipient-gift">
      <h2>This keepsake is unavailable.</h2>
      <p>The link may have expired or the creator may have deleted it.</p>
      <NuxtLink to="/" class="button secondary">Visit Bloomframe</NuxtLink>
    </section>
  </main>
</template>
