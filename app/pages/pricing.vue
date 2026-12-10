<script setup lang="ts">
import { Check, Copy, Flower2 } from 'lucide-vue-next'
useHead({
  title: 'Ad-Free — Bloomframe',
  meta: [{ name: 'referrer', content: 'no-referrer' }],
})
const route = useRoute()
const { data } = await useFetch('/api/availability')
const busy = ref(false)
const status = ref('')
const restore = ref('')
const code = ref('')
async function checkout() {
  busy.value = true
  status.value = ''
  try {
    const { url } = await $fetch('/api/billing/checkout', { method: 'POST' })
    window.location.assign(url)
  } catch {
    status.value = 'Checkout could not be started.'
    busy.value = false
  }
}
async function redeem(type: 'checkout' | 'pending' | 'restore', value = '') {
  if (busy.value) return
  busy.value = true
  status.value = ''
  try {
    await $fetch('/api/billing/redeem', {
      method: 'POST',
      body: { type, value: value.trim() },
    })
    window.location.replace('/pricing?recovered=1')
  } catch {
    status.value =
      'We couldn’t verify your payment. Check your recovery code or try again in a moment.'
  } finally {
    busy.value = false
  }
}
async function getRecoveryCode() {
  busy.value = true
  try {
    code.value = (await $fetch('/api/billing/recovery')).code
    status.value = 'Ad-Free is active on this browser.'
  } catch {
    status.value = 'The recovery code could not be loaded. Please try again.'
  } finally {
    busy.value = false
  }
}
onMounted(() => {
  if (typeof route.query.checkout === 'string')
    void redeem('checkout', route.query.checkout)
  else if (route.query.recovered === '1' && data.value?.adFree)
    void getRecoveryCode()
})
async function copyCode() {
  try {
    await navigator.clipboard.writeText(code.value)
    status.value = 'Recovery code copied.'
  } catch {
    status.value = 'Select and copy your recovery code.'
  }
}
</script>
<template>
  <section class="shell section info-page">
    <p class="eyebrow"><Flower2 :size="16" /> BLOOMFRAME AD-FREE</p>
    <h1>A quieter way to create.</h1>
    <p>
      The studios, downloads, and recipient experience are free for everyone.
      The one-time Ad-Free upgrade removes eligible ads as long as Bloomframe
      offers the service.
    </p>
    <div class="plans">
      <article>
        <h2>Free Studio</h2>
        <p>Start with any template and create at your own pace.</p>
        <ul>
          <li><Check /> Photobooth and keepsake editor</li>
          <li><Check /> High-resolution PNG and JPEG</li>
          <li><Check /> Shareable links where publishing is available</li>
        </ul>
        <NuxtLink to="/create" class="button secondary"
          >Start creating</NuxtLink
        >
      </article>
      <article>
        <h2>Ad-Free</h2>
        <p>One purchase, with a recovery code for your other devices.</p>
        <ul>
          <li><Check /> All creative tools</li>
          <li><Check /> No ads on eligible content pages</li>
          <li><Check /> Restore your purchase on another browser</li>
        </ul>
        <div v-if="data?.adFree">
          <p role="status">Ad-Free is active.</p>
          <button
            class="button secondary"
            :disabled="busy"
            @click="getRecoveryCode"
          >
            Show recovery code
          </button>
        </div>
        <button
          v-else-if="data?.checkout"
          class="button primary"
          :disabled="busy"
          @click="checkout"
        >
          See price and buy with Stripe
        </button>
        <p v-else>Checkout is currently unavailable.</p>
      </article>
    </div>
    <form
      v-if="data?.checkout"
      class="restore-form"
      @submit.prevent="redeem('restore', restore)"
    >
      <h2>Restore a purchase</h2>
      <label
        >Recovery code<input
          v-model="restore"
          type="text"
          required
          autocomplete="off"
          maxlength="220" /></label
      ><button class="button secondary" :disabled="busy">
        Restore Ad-Free
      </button>
    </form>
    <button
      v-if="data?.checkout && !data.adFree"
      class="text-link"
      :disabled="busy"
      @click="redeem('pending')"
    >
      Check a recent purchase on this browser
    </button>
    <div v-if="code" class="restore-form">
      <label
        >Save this code somewhere safe<input :value="code" readonly /></label
      ><button class="button secondary" @click="copyCode">
        <Copy :size="16" /> Copy recovery code
      </button>
    </div>
    <p v-if="status" class="status" role="status">{{ status }}</p>
  </section>
</template>
