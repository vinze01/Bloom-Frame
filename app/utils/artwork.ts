import type { Sticker, Template } from '~/data/templates'
import { stickerGlyph } from '~/data/stickers'
import {
  artworkSize,
  photoBoxes,
  frameGeometry,
  stickerGeometry,
  defaultCaption,
  defaultPhoto,
  fonts,
  clamp,
} from './canvas-elements'
import type { Box, CaptionStyle, PhotoAdjustment } from './canvas-elements'

export type Draft = {
  templateId: string
  photos: (string | null)[]
  count: number
  paper: string
  ink: string
  texture: Template['texture']
  filter: string
  round: boolean
  border: boolean
  date: string
  caption: string
  recipient: string
  message: string
  reveal: boolean
  stickers: Sticker[]
  adjustments?: (PhotoAdjustment | undefined)[]
  captionStyle?: CaptionStyle
}

export const filters = [
  { label: 'Original', value: 'none' },
  { label: 'Soft film', value: 'sepia(.25) saturate(.82) contrast(.94)' },
  { label: 'Black & white', value: 'grayscale(1) contrast(1.08)' },
  { label: 'Warm afternoon', value: 'sepia(.45) saturate(1.2)' },
  {
    label: 'Faded postcard',
    value: 'saturate(.62) contrast(.82) brightness(1.1)',
  },
]
export function makeDraft(template: Template): Draft {
  return {
    templateId: template.id,
    photos: Array(4).fill(null),
    count:
      template.group === 'booth'
        ? template.id === 'classic-film'
          ? 3
          : 4
        : template.boxes.length,
    paper: template.color,
    ink: template.ink,
    texture: template.texture,
    filter: 'none',
    round: false,
    border: true,
    date: '',
    caption: template.title,
    recipient: '',
    message: '',
    reveal: true,
    stickers: template.stickers.map((sticker) => ({ ...sticker })),
    captionStyle: { ...defaultCaption, ...template.captionStyle },
  }
}

export function loadPhoto(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const photo = new Image()
    photo.onload = () => resolve(photo)
    photo.onerror = () => reject(new Error('This image could not be opened.'))
    photo.src = source
  })
}

export async function importPhoto(file: File, sticker = false) {
  const formats = sticker
    ? ['image/jpeg', 'image/png', 'image/webp']
    : ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  const limit = sticker ? 8 : 12
  if (!formats.includes(file.type) || file.size > limit * 1024 * 1024) {
    throw new Error(
      sticker
        ? 'Choose a PNG, JPEG, or WebP sticker under 8 MB.'
        : 'Choose a JPEG, PNG, WebP, or AVIF photo under 12 MB.',
    )
  }
  const url = URL.createObjectURL(file)
  try {
    const image = await loadPhoto(url)
    const scale = Math.min(
      1,
      (sticker ? 1440 : 1800) / Math.max(image.width, image.height),
    )
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const ctx = canvas.getContext('2d')!
    if (!sticker) {
      ctx.fillStyle = '#fffdf8'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL(sticker ? 'image/webp' : 'image/jpeg', 0.94)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function drawSticker(
  ctx: CanvasRenderingContext2D,
  sticker: Sticker,
  box: Box,
  image?: HTMLImageElement | null,
) {
  ctx.save()
  ctx.translate(box.x, box.y)
  ctx.rotate((box.angle * Math.PI) / 180)
  if (sticker.kind === 'image') {
    if (image)
      ctx.drawImage(
        image,
        -box.width / 2,
        -box.height / 2,
        box.width,
        box.height,
      )
  } else if (!['daisy', 'sprig', 'heart', 'star'].includes(sticker.kind)) {
    ctx.font =
      box.width * 0.82 +
      'px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(stickerGlyph(sticker.kind) ?? '', 0, 0, box.width)
  } else {
    ctx.scale(box.width / 100, box.width / 100)
    if (sticker.kind === 'daisy') {
      ctx.fillStyle = '#f4eee0'
      ctx.strokeStyle = '#a96576'
      ctx.lineWidth = 2
      for (let i = 0; i < 8; i++) {
        ctx.beginPath()
        ctx.ellipse(0, -26, 11, 21, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.rotate(Math.PI / 4)
      }
      ctx.fillStyle = '#dca455'
      ctx.beginPath()
      ctx.arc(0, 0, 13, 0, Math.PI * 2)
      ctx.fill()
    } else if (sticker.kind === 'sprig') {
      ctx.strokeStyle = '#465d3e'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(-6, 62)
      ctx.quadraticCurveTo(12, 10, 0, -63)
      ctx.stroke()
      ctx.fillStyle = '#677c53'
      for (let i = 0; i < 7; i++) {
        const side = i % 2 ? -1 : 1
        ctx.beginPath()
        ctx.ellipse(side * 13, 41 - i * 15, 23, 7, side * -0.68, 0, Math.PI * 2)
        ctx.fill()
      }
    } else {
      ctx.fillStyle = sticker.kind === 'heart' ? '#a35271' : '#ad7740'
      const path =
        sticker.kind === 'heart'
          ? 'M0 35 C-16 21 -46 3 -46 -17 C-46 -43 -14 -45 0 -23 C14 -45 46 -43 46 -17 C46 3 16 21 0 35Z'
          : 'M0 -49 Q7 -7 46 0 Q7 7 0 49 Q-7 7 -46 0 Q-7 -7 0 -49Z'
      ctx.fill(new Path2D(path))
    }
  }
  ctx.restore()
}

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  frame: Box,
  photo: HTMLImageElement | null | undefined,
  draft: Draft,
  index: number,
) {
  const { x, y, angle, width, height } = frame
  const adjustment = draft.adjustments?.[index] ?? defaultPhoto
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((angle * Math.PI) / 180)
  const radius = draft.round ? 18 : 0
  if (draft.border) {
    ctx.fillStyle = '#fff6e6'
    ctx.beginPath()
    ctx.roundRect(
      -width / 2 - 5,
      -height / 2 - 5,
      width + 10,
      height + 10,
      radius,
    )
    ctx.fill()
  }
  ctx.beginPath()
  ctx.roundRect(-width / 2, -height / 2, width, height, radius)
  ctx.clip()
  ctx.fillStyle = draft.border ? '#fff6e6' : draft.paper
  ctx.fillRect(-width / 2, -height / 2, width, height)
  if (photo?.naturalWidth) {
    const angle = (adjustment.rotation * Math.PI) / 180
    const cos = Math.abs(Math.cos(angle)),
      sin = Math.abs(Math.sin(angle))
    const initial =
      adjustment.fit === 'contain'
        ? Math.min(
            width / (photo.naturalWidth * cos + photo.naturalHeight * sin),
            height / (photo.naturalWidth * sin + photo.naturalHeight * cos),
          )
        : Math.max(
            (width * cos + height * sin) / photo.naturalWidth,
            (width * sin + height * cos) / photo.naturalHeight,
          )
    const scale = initial * adjustment.zoom
    const photoWidth = photo.naturalWidth * scale
    const photoHeight = photo.naturalHeight * scale
    ctx.translate((adjustment.x * width) / 100, (adjustment.y * height) / 100)
    ctx.rotate(angle)
    ctx.filter = filters.some((filter) => filter.value === draft.filter)
      ? draft.filter
      : 'none'
    ctx.drawImage(
      photo,
      -photoWidth / 2,
      -photoHeight / 2,
      photoWidth,
      photoHeight,
    )
  } else {
    ctx.fillStyle = '#e3d8cc'
    ctx.fillRect(-width / 2, -height / 2, width, height)
    ctx.fillStyle = '#655461'
    ctx.font = '15px "DM Sans Variable", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('PHOTO ' + (index + 1), 0, 5)
  }
  ctx.restore()
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  d: Draft,
  w: number,
  h: number,
) {
  if (!d.caption.trim()) return
  const style = { ...defaultCaption, ...d.captionStyle }
  const maxWidth = w - 68
  const rows = d.caption.split('\n').slice(0, 4)
  ctx.save()
  ctx.fillStyle = style.color || d.ink
  const font = fonts[style.family].stack
  ctx.font = style.weight + ' ' + style.size + 'px ' + font
  // Instrument Serif has a regular cut. A real bold serif face is used for its bold option.
  if (style.family === 'editorial' && style.weight >= 600)
    ctx.font = 'bold ' + style.size + 'px Georgia, serif'
  ctx.textAlign = style.align
  ctx.letterSpacing = style.spacing + 'px'
  const widths = rows.map((row) => Math.min(ctx.measureText(row).width, maxWidth))
  const width = Math.max(...widths)
  const align = style.align === 'left' ? 0 : style.align === 'right' ? 1 : 0.5
  const lineHeight = Math.min(
    style.size * style.lineHeight,
    (h - 34 - style.size * 1.1) / Math.max(1, rows.length - 1),
  )
  const above = (rows.length - 1) * lineHeight + style.size * 0.86
  const below = style.size * 0.24
  const x = clamp((style.x * w) / 100, 17 + align * width, w - 17 - (1 - align) * width)
  const baseline = clamp(h - 61 + (style.y * h) / 100, 17 + above, h - 17 - below)
  rows.forEach((row, i) => {
    const rowWidth = widths[i]!
    const left = align * rowWidth
    const y = baseline - (rows.length - 1 - i) * lineHeight
    if (row && style.highlight) {
      ctx.fillStyle = style.highlight
      ctx.fillRect(
        x - left - 5,
        y - style.size * 0.86,
        rowWidth + 10,
        style.size * 1.1,
      )
    }
    ctx.fillStyle = style.color || d.ink
    ctx.fillText(row, x, y, maxWidth)
  })
  ctx.restore()
  return {
    box: {
      x: x + (0.5 - align) * width,
      y: baseline + (below - above) / 2,
      width,
      height: above + below,
      angle: 0,
    },
    x,
    baseline,
  }
}
function drawPaperDetails(
  ctx: CanvasRenderingContext2D,
  template: Template,
  d: Draft,
  w: number,
  h: number,
) {
  ctx.strokeStyle = d.ink
  ctx.fillStyle = d.ink
  ctx.globalAlpha = 0.42
  const motif = template.motif
  if (motif !== 'minimal') ctx.strokeRect(12, 12, w - 24, h - 24)
  if (motif === 'film') {
    for (let y = 32; y < h - 34; y += 28) {
      ctx.fillRect(18, y, 7, 11)
      ctx.fillRect(w - 25, y, 7, 11)
    }
  } else if (motif === 'postcard') {
    ctx.setLineDash([4, 6])
    ctx.strokeRect(19, 19, w - 38, h - 38)
    ctx.setLineDash([])
    ctx.strokeRect(w - 75, 29, 39, 31)
  } else if (motif === 'arcade') {
    for (let x = 26; x < w - 26; x += 15) {
      ctx.fillRect(x, 27 + (x % 2) * 8, 8, 8)
      ctx.fillRect(x, h - 29 - (x % 2) * 8, 8, 8)
    }
  } else if (motif === 'letter') {
    for (let y = Math.round(h * 0.68); y < h - 24; y += 25)
      ctx.fillRect(32, y, w - 64, 1)
  } else if (motif === 'diary') {
    ctx.fillRect(39, 22, 1, h - 44)
    for (let y = 34; y < h - 25; y += 48) {
      ctx.beginPath()
      ctx.arc(24, y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (motif === 'botanical') {
    ctx.strokeRect(19, 19, w - 38, h - 38)
  }
  ctx.globalAlpha = 1
}

export function renderArtwork(
  canvas: HTMLCanvasElement,
  d: Draft,
  template: Template,
  images: (HTMLImageElement | null | undefined)[],
  scale = 3,
  stickerImages = new Map<string, HTMLImageElement | null>(),
) {
  const { width: w, height: h } = artworkSize(d, template)
  const pixelWidth = Math.round(w * scale),
    pixelHeight = Math.round(h * scale)
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight
  const ctx = canvas.getContext('2d', { alpha: false })!
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = d.paper
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = d.ink
  if (d.texture === 'paper') {
    ctx.globalAlpha = 0.12
    for (let i = 0; i < 2300; i++)
      ctx.fillRect((i * 97.31) % w, (i * 171.29) % h, 1, 1)
  } else if (d.texture !== 'plain') {
    ctx.globalAlpha = 0.12
    for (let x = 8; x < w; x += 15) {
      if (d.texture === 'grid') ctx.fillRect(x, 0, 1, h)
      else for (let y = 8; y < h; y += 15) ctx.fillRect(x, y, 1.5, 1.5)
    }
    if (d.texture === 'grid')
      for (let y = 8; y < h; y += 15) ctx.fillRect(0, y, w, 1)
  }
  drawPaperDetails(ctx, template, d, w, h)
  ctx.textAlign = 'center'
  ctx.font = '600 12px "DM Sans Variable", sans-serif'
  ctx.fillText(
    template.heading ??
      (template.group === 'booth'
        ? 'B L O O M F R A M E   P H O T O B O O T H'
        : 'A   L I T T L E   K E E P S A K E'),
    w / 2,
    template.group === 'booth' ? 49 : 58,
    w - 52,
  )
  const frames = photoBoxes(d, template).map((box) => frameGeometry(box, w, h))
  frames.forEach((frame, i) => drawPhoto(ctx, frame, images[i], d, i))
  const caption = drawCaption(ctx, d, w, h)
  ctx.fillStyle = d.ink
  ctx.font = '14px "DM Sans Variable", sans-serif'
  ctx.fillText(
    [d.recipient ? 'For ' + d.recipient : '', d.date]
      .filter(Boolean)
      .join('  ·  '),
    w / 2,
    h - 34,
    w - 68,
  )
  d.stickers.forEach((sticker) => {
    if (sticker.photo !== undefined && !frames[sticker.photo]) return
    drawSticker(
      ctx,
      sticker,
      stickerGeometry(sticker, w, h, frames),
      sticker.source ? stickerImages.get(sticker.source) : null,
    )
  })
  return caption
}
