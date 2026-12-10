<script setup lang="ts">
defineProps<{ placement: 'journal' }>()
const config = useRuntimeConfig()
const { data: initial } = await useFetch('/api/availability', {
  key: 'advertising-availability',
})
const mount = ref<HTMLElement>()
const consent = ref(false)
const ad = ref<{ client: string; journal: string } | null>(null)
const placeholder = computed(() =>
  Boolean(
    import.meta.dev &&
      config.public.adPlaceholders &&
      initial.value &&
      !initial.value.adFree &&
      !initial.value.ads,
  ),
)
const reserved = computed(() =>
  Boolean(initial.value?.ads || placeholder.value),
)
type AdWindow = Window & {
  adsbygoogle?: unknown[]
  bloomframeAdConsent?: boolean
  bloomframeAdScript?: Promise<void>
}
let active = true
let requested = false
async function check() {
  const browser = window as AdWindow
  consent.value = browser.bloomframeAdConsent === true
  try {
    const state = await $fetch('/api/availability')
    if (!active) return
    initial.value = state
    ad.value = state.ads
    if (!consent.value || !ad.value || requested) return
    await nextTick()
    if (!active || !mount.value || !browser.bloomframeAdConsent || !ad.value)
      return
    requested = true
    browser.bloomframeAdScript ??= new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.async = true
      script.crossOrigin = 'anonymous'
      script.src =
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
        state.ads!.client
      script.onload = () => resolve()
      script.onerror = () =>
        reject(new Error('Advertisement script unavailable'))
      document.head.append(script)
    })
    await browser.bloomframeAdScript
    if (active && mount.value && browser.bloomframeAdConsent)
      (browser.adsbygoogle ??= []).push({})
  } catch {
    if (active) ad.value = null
  }
}
const updateConsent = () => {
  void check()
}
onMounted(() => {
  window.addEventListener('bloomframe:ad-consent', updateConsent)
  void check()
})
onBeforeUnmount(() => {
  active = false
  window.removeEventListener('bloomframe:ad-consent', updateConsent)
})
</script>
<template>
  <aside
    v-if="reserved"
    class="ad-slot"
    :class="{ 'ad-reserved': !placeholder && !(ad && consent) }"
    aria-label="Advertisement"
    :aria-hidden="!placeholder && !(ad && consent)"
  >
    <span>{{
      placeholder ? 'Advertisement · development placeholder' : 'Advertisement'
    }}</span>
    <ins
      v-if="ad && consent"
      ref="mount"
      class="adsbygoogle"
      style="display: block; min-height: 100px"
      :data-ad-client="ad.client"
      :data-ad-slot="ad[placement]"
      data-ad-format="horizontal"
    />
  </aside>
</template>
