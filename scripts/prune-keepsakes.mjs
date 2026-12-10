import { readdir, stat, unlink } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'

const directory = process.env.NUXT_KEEPSAKE_DIR || process.argv[2]
if (!directory) throw new Error('Provide the private keepsake directory as an argument or NUXT_KEEPSAKE_DIR.')
const root = resolve(directory)
const threshold = Date.now() - 31 * 24 * 60 * 60 * 1000
let removed = 0
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isFile() || !/^[A-Za-z0-9_-]{24}\.json(?:\.[a-f0-9]{16}\.tmp)?$/.test(basename(entry.name))) continue
  const path = join(root, entry.name)
  try {
    const info = await stat(path)
    if (info.mtimeMs >= threshold) continue
    await unlink(path)
    removed++
  } catch (error) { if (error.code !== 'ENOENT') throw error }
}
console.log('Expired keepsake files removed:', removed)
