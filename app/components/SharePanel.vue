<script setup lang="ts">
import { Copy, ExternalLink, Share2, X } from 'lucide-vue-next'
import QRCode from 'qrcode'
import type { Draft } from '~/utils/artwork'
const props = defineProps<{
  draft: Draft
  image: string
  sendFirst?: boolean
}>()
const emit = defineEmits<{ close: [] }>()
type Published = { slug: string; token: string; url: string; expiresAt: string }
const dialog = ref<HTMLDialogElement>()
const published = ref<Published>()
const records = shallowRef<Published[]>([])
const qr = ref('')
const notice = ref('')
const busy = ref(false)
const confirmed = ref(false)
const removeConfirmed = ref(false)
const publishedStorage = 'bloomframe-published'
const link = ref<HTMLInputElement>()
const canShare = ref(false)
const { data: availability, status } = await useFetch('/api/keepsakes/status', {
  lazy: true,
  server: false,
})

function remember() {
  try {
    localStorage.setItem(publishedStorage, JSON.stringify(records.value))
  } catch {
    notice.value =
      'Browser storage is unavailable. Save the management code somewhere safe.'
  }
}
function selectRecord(record?: Published) {
  published.value = record
  qr.value = ''
  removeConfirmed.value = false
  if (record) {
    void showQR(record.url)
    void verifyRecord(record)
  }
}
async function showQR(url: string) {
  try {
    const code = await QRCode.toDataURL(url, { width: 240, margin: 2 })
    if (published.value?.url === url) qr.value = code
  } catch {
    notice.value =
      'The QR code could not be rendered. You can still copy the share link.'
  }
}
onMounted(() => {
  dialog.value?.showModal()
  canShare.value = typeof navigator.share === 'function'
  try {
    const saved = JSON.parse(
      localStorage.getItem(publishedStorage) ?? 'null',
    ) as Published[] | Published | null
    records.value = (
      Array.isArray(saved) ? saved : saved ? [saved] : []
    ).filter((record) => Date.parse(record.expiresAt) > Date.now())
  } catch {
    /* No stored management record */
  }
})
async function publish() {
  if (!confirmed.value || busy.value) return
  notice.value = ''
  busy.value = true
  try {
    const record = await $fetch<Published>('/api/keepsakes', {
      method: 'POST',
      body: {
        image: props.image,
        recipient: props.draft.recipient,
        message: props.draft.message,
        reveal: props.draft.reveal,
      },
    })
    records.value = [record, ...records.value]
    remember()
    selectRecord(record)
    confirmed.value = false
  } catch (error) {
    notice.value =
      (error as { data?: { statusMessage?: string } }).data?.statusMessage ??
      'Publishing failed. Please try again.'
  } finally {
    busy.value = false
  }
}
async function unpublish() {
  if (busy.value || !published.value || !removeConfirmed.value) return
  busy.value = true
  notice.value = ''
  try {
    await $fetch('/api/keepsakes/' + published.value.slug, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + published.value.token },
    })
    records.value = records.value.filter(
      (record) => record.slug !== published.value?.slug,
    )
    selectRecord()
    remember()
    notice.value = 'Your published keepsake was deleted.'
  } catch (error) {
    notice.value =
      (error as { data?: { statusMessage?: string } }).data?.statusMessage ??
      'The keepsake could not be deleted. Please try again.'
  } finally {
    busy.value = false
  }
}
async function verifyRecord(record: Published) {
  try {
    await $fetch('/api/keepsakes/' + record.slug)
  } catch (error) {
    if (published.value?.slug !== record.slug) return
    if ((error as { statusCode?: number }).statusCode === 404) {
      records.value = records.value.filter((item) => item.slug !== record.slug)
      selectRecord()
      remember()
      notice.value = 'This link is no longer published.'
    }
  }
}
async function share() {
  if (!published.value || !canShare.value) return
  try {
    await navigator.share({
      title: 'A little keepsake from Bloomframe',
      url: published.value.url,
    })
  } catch (error) {
    if ((error as Error).name !== 'AbortError') await copy(published.value.url)
  }
}
async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    notice.value = 'Copied.'
  } catch {
    if (value === published.value?.url) {
      link.value?.focus()
      link.value?.select()
    }
    notice.value = 'Select and copy the text above.'
  }
}
</script>
<template>
  <dialog
    ref="dialog"
    class="paper-dialog share-dialog"
    @close="emit('close')"
    @cancel="busy && $event.preventDefault()"
  >
    <div class="dialog-body">
      <button
        class="icon-button dialog-close"
        aria-label="Close recipient preview"
        :disabled="busy"
        @click="dialog?.close()"
      >
        <X :size="20" />
      </button>
      <RecipientGift
        v-if="!sendFirst"
        :recipient="draft.recipient"
        :message="draft.message"
        :image="image"
        :reveal="draft.reveal"
        preview
      />
      <section class="dialog-copy publish-controls">
        <template v-if="published">
          <button class="text-link" :disabled="busy" @click="selectRecord()">
            Back to sharing
          </button>
          <h2>Your published gift</h2>
          <p>
            Available until {{ published.expiresAt.slice(0, 10) }}. Anyone with
            the link can open it.
          </p>
          <label
            >Share link
            <input
              ref="link"
              :value="published.url"
              readonly
              @focus="($event.target as HTMLInputElement).select()"
          /></label>
          <div class="inline-controls">
            <button v-if="canShare" class="button primary" @click="share">
              <Share2 :size="16" /> Share gift
            </button>
            <button class="button secondary" @click="copy(published.url)">
              <Copy :size="15" /> Copy link</button
            ><a
              class="button secondary"
              :href="published.url"
              target="_blank"
              rel="noreferrer"
              ><ExternalLink :size="15" /> Open link</a
            >
          </div>
          <div v-if="qr" class="qr">
            <img
              :src="qr"
              alt="QR code for this keepsake"
              width="120"
              height="120"
            /><a :href="qr" download="bloomframe-qr.png" class="text-link"
              >Download QR code</a
            >
          </div>
          <details>
            <summary>Manage your published gift</summary>
            <label
              >Private management code<input
                :value="published.slug + '.' + published.token"
                readonly /></label
            ><button
              class="button secondary"
              @click="copy(published.slug + '.' + published.token)"
            >
              Copy code
            </button>
            <p>
              Keep this code to delete the gift from another device via Support.
            </p>
            <label class="check"
              ><input v-model="removeConfirmed" type="checkbox" /> Delete this
              gift and disable its link</label
            ><button
              class="button secondary"
              :disabled="!removeConfirmed || busy"
              @click="unpublish"
            >
              Delete published gift
            </button>
          </details>
        </template>
        <template v-else>
          <h2>{{ sendFirst ? 'Send This Gift' : 'Share your keepsake' }}</h2>
          <p v-if="availability?.publishing">
            Publishing sends the finished image, name, and note to Bloomframe.
            The link works for anyone who has it for up to 30 days. You can
            delete it sooner.
          </p>
          <p v-if="availability?.publishing && availability.local">
            This link opens on this computer. A hosted Bloomframe address is
            required to send it to someone else.
          </p>
          <p v-else-if="status === 'pending'" role="status">
            Checking publishing availability…
          </p>
          <p v-else-if="!availability?.publishing">
            This server needs a sharing origin and persistent storage. You can
            still download the finished image.
          </p>
          <details v-if="records.length">
            <summary>Manage published gifts</summary>
            <ul>
              <li v-for="record in records" :key="record.slug">
                <button class="text-link" @click="selectRecord(record)">
                  {{ record.slug.slice(0, 8) }} · Expires
                  {{ record.expiresAt.slice(0, 10) }}
                </button>
              </li>
            </ul>
          </details>
          <label v-if="availability?.publishing" class="check"
            ><input v-model="confirmed" type="checkbox" /> I’m ready to publish
            this gift</label
          >
          <button
            v-if="availability?.publishing"
            class="button primary"
            :disabled="!confirmed || busy"
            @click="publish"
          >
            {{ busy ? 'Publishing…' : 'Publish keepsake' }}
          </button>
        </template>
        <p v-if="notice" class="status" role="status">{{ notice }}</p>
      </section>
      <details v-if="sendFirst" class="share-preview">
        <summary>Preview the recipient experience</summary>
        <RecipientGift
          :recipient="draft.recipient"
          :message="draft.message"
          :image="image"
          :reveal="draft.reveal"
          preview
        />
      </details>
    </div>
  </dialog>
</template>
