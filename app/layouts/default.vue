<script setup lang="ts">
import { ArrowUpRight, Menu, X } from 'lucide-vue-next'
const menu = ref(false)
const { showAdFreePromotion } = useRuntimeConfig().public
const route = useRoute()
watch(
  () => route.path,
  () => {
    menu.value = false
  },
)
const links = [
  { label: 'Photobooth', to: '/photobooth' },
  { label: 'Keepsake Studio', to: '/create' },
  { label: 'Templates', to: '/templates' },
  { label: 'How it works', to: '/#how-it-works' },
]
</script>

<template>
  <header class="site-header">
    <div class="shell nav-inner">
      <NuxtLink to="/" class="brand"
        ><img src="/bloom.svg" alt="" width="27" height="27" /> Bloomframe<span
          >.</span
        ></NuxtLink
      >
      <button
        class="menu-toggle icon-button"
        type="button"
        aria-controls="primary-nav"
        :aria-expanded="menu"
        aria-label="Toggle navigation"
        @click="menu = !menu"
      >
        <X v-if="menu" :size="21" /><Menu v-else :size="21" />
      </button>
      <nav
        id="primary-nav"
        aria-label="Main navigation"
        :class="{ open: menu }"
      >
        <NuxtLink v-for="link in links" :key="link.to" :to="link.to">{{
          link.label
        }}</NuxtLink>
      </nav>
      <NuxtLink v-if="showAdFreePromotion" to="/pricing" class="nav-upgrade"
        >Go Ad-Free <ArrowUpRight :size="14"
      /></NuxtLink>
    </div>
  </header>
  <main id="main"><slot /></main>
  <footer class="site-footer">
    <div class="shell footer-inner">
      <div>
        <NuxtLink to="/" class="brand"
          ><img src="/bloom.svg" alt="" width="25" height="25" />
          Bloomframe<span>.</span></NuxtLink
        >
        <p>Little moments, made into keepsakes.</p>
      </div>
      <nav aria-label="Footer navigation">
        <NuxtLink to="/inspiration">Inspiration</NuxtLink
        ><NuxtLink v-if="showAdFreePromotion" to="/pricing">Ad-Free</NuxtLink
        ><NuxtLink to="/privacy">Privacy</NuxtLink
        ><NuxtLink to="/terms">Terms</NuxtLink
        ><NuxtLink to="/support">Support</NuxtLink>
        <a href="https://buymeacoffee.com/vinze">Buy Me a Coffee</a>
      </nav>
    </div>
  </footer>
</template>
