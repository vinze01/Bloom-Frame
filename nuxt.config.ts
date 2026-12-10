import { resolve, sep } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

const giftDirectory = resolve(
  process.env.NUXT_KEEPSAKE_DIR || '.bloomframe-data',
)
  .split(sep)
  .join('/')

export default defineNuxtConfig({
  compatibilityDate: '2025-11-01',
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  vite: {
    plugins: [tailwindcss()],
    server: {
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem,key,p12,pfx,cer,der}',
          '.npmrc',
          '.yarnrc.yml',
          '**/.git/**',
          '**/.bloomframe-data/**',
          giftDirectory + '/**',
        ],
      },
    },
  },
  app: {
    head: {
      title: 'Bloomframe — Little moments, made into keepsakes',
      meta: [
        {
          name: 'description',
          content:
            'A little photo booth and paper studio for making something personal.',
        },
      ],
      link: [{ rel: 'icon', href: '/bloom.svg', type: 'image/svg+xml' }],
    },
  },
  runtimeConfig: {
    keepsakeDir: '',
    databaseUrl: '',
    s3Endpoint: '',
    s3Region: '',
    s3Bucket: '',
    s3Key: '',
    s3Secret: '',
    stripeKey: '',
    stripePrice: '',
    sessionSecret: '',
    siteOrigin: '',
    adsEnabled: false,
    adsClient: '',
    adsJournalSlot: '',
    public: {
      adPlaceholders: false,
      showAdFreePromotion: false,
      supportEmail: '',
    },
  },
  routeRules: {
    '/keepsake/**': {
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'private, no-store',
        'Referrer-Policy': 'no-referrer',
      },
    },
    '/api/**': {
      headers: {
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  },
})
