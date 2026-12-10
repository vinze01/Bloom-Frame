import type { Draft } from './artwork'
import type { Template } from '~/data/templates'

function openDraftStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('bloomframe-drafts', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('studio')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function readDraft(
  group: Template['group'],
): Promise<Draft | undefined> {
  const db = await openDraftStore()
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('studio').objectStore('studio').get(group)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}
export async function saveDraft(group: Template['group'], draft: Draft) {
  const db = await openDraftStore()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('studio', 'readwrite')
      tx.objectStore('studio').put(draft, group)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
