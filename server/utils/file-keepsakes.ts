import { randomBytes } from 'node:crypto'
import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import { resolve } from 'node:path'

export type StoredGift = {
  recipient: string
  message: string
  reveal: boolean
  expires_at: string
  token_hash: string
  image: string
}
const missing = (error: unknown) =>
  (error as NodeJS.ErrnoException).code === 'ENOENT'
const filename = (directory: string, slug: string) =>
  resolve(directory, slug + '.json')

export async function writeGiftFile(
  directory: string,
  slug: string,
  gift: StoredGift,
) {
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const target = filename(directory, slug)
  const temp = target + '.' + randomBytes(8).toString('hex') + '.tmp'
  try {
    const handle = await open(temp, 'wx', 0o600)
    try {
      await handle.writeFile(JSON.stringify(gift), 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await rename(temp, target)
  } finally {
    await unlink(temp).catch(() => {})
  }
}
export async function readGiftFile(
  directory: string,
  slug: string,
): Promise<StoredGift | null> {
  try {
    return JSON.parse(
      await readFile(filename(directory, slug), 'utf8'),
    ) as StoredGift
  } catch (error) {
    if (missing(error)) return null
    throw error
  }
}
export async function deleteGiftFile(directory: string, slug: string) {
  try {
    await unlink(filename(directory, slug))
  } catch (error) {
    if (!missing(error)) throw error
  }
}
