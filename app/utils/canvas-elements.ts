import type { PhotoBox, Sticker, Template } from '~/data/templates'
import type { Draft } from '~/utils/artwork'

export type Point = { x: number; y: number }
export type Box = Point & { width: number; height: number; angle: number }
export type PhotoAdjustment = {
  x: number
  y: number
  zoom: number
  rotation: number
  fit: 'cover' | 'contain'
}
export type CaptionStyle = {
  family: 'editorial' | 'postcard' | 'scrapbook' | 'film'
  size: number
  weight: number
  color: string
  align: 'left' | 'center' | 'right'
  spacing: number
  lineHeight: number
  x: number
  y: number
  highlight: string
}
export type Selection = { type: 'photo' | 'sticker'; index: number } | { type: 'caption' }

export const fonts = {
  editorial: {
    name: 'Editorial serif',
    stack: '"Instrument Serif", Georgia, serif',
  },
  postcard: { name: 'Postcard serif', stack: 'Georgia, serif' },
  scrapbook: {
    name: 'Scrapbook sans',
    stack: '"DM Sans Variable", sans-serif',
  },
  film: { name: 'Film typewriter', stack: '"Courier New", monospace' },
} as const
export const defaultPhoto: PhotoAdjustment = {
  x: 0,
  y: 0,
  zoom: 1,
  rotation: 0,
  fit: 'cover',
}
export const defaultCaption: CaptionStyle = {
  family: 'editorial',
  size: 42,
  weight: 400,
  color: '',
  align: 'center',
  spacing: 0,
  lineHeight: 1.15,
  x: 50,
  y: 0,
  highlight: '',
}
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))
export function artworkSize(draft: Draft, template: Template) {
  return {
    width: template.width ?? (template.id === 'classic-film' ? 420 : 540),
    height:
      template.id === 'classic-film'
        ? 155 + 278 * draft.count
        : template.height,
  }
}
export function photoBoxes(draft: Draft, template: Template): PhotoBox[] {
  if (template.group === 'gift') return template.boxes
  if (template.boxes.length) return template.boxes.slice(0, draft.count)
  if (template.id === 'classic-film') {
    const { height } = artworkSize(draft, template)
    return Array.from({ length: draft.count }, (_, i) => [
      0.075,
      (84 + 278 * i) / height,
      0.85,
      251 / height,
    ])
  }
  return Array.from({ length: draft.count }, (_, i) => [
    draft.count === 3 && i === 2 ? 0.285 : 0.065 + (i % 2) * 0.44,
    (draft.count === 2 ? 0.32 : 0.145) + Math.floor(i / 2) * 0.35,
    0.43,
    0.31,
  ])
}
export function frameGeometry(box: PhotoBox, w: number, h: number): Box {
  const [x, y, width, height, angle = 0] = box
  return {
    x: (x + width / 2) * w,
    y: (y + height / 2) * h,
    width: width * w,
    height: height * h,
    angle,
  }
}
export function rotate(point: Point, angle: number): Point {
  const r = (angle * Math.PI) / 180
  return {
    x: point.x * Math.cos(r) - point.y * Math.sin(r),
    y: point.x * Math.sin(r) + point.y * Math.cos(r),
  }
}
export function relative(point: Point, box: Box) {
  return rotate({ x: point.x - box.x, y: point.y - box.y }, -box.angle)
}
export function contains(box: Box, point: Point, padding = 0) {
  const p = relative(point, box)
  return (
    Math.abs(p.x) <= box.width / 2 + padding &&
    Math.abs(p.y) <= box.height / 2 + padding
  )
}
export function stickerGeometry(
  sticker: Sticker,
  w: number,
  h: number,
  frames: Box[],
): Box {
  const anchor = sticker.photo === undefined ? undefined : frames[sticker.photo]
  const offset = anchor
    ? rotate(
        {
          x: (sticker.x / 100 - 0.5) * anchor.width,
          y: (sticker.y / 100 - 0.5) * anchor.height,
        },
        anchor.angle,
      )
    : null
  const size = (sticker.size * w) / 100
  const ratio = sticker.aspect ?? 1
  const width = size * Math.min(1, ratio)
  const height =
    size * Math.min(1, 1 / ratio) * (sticker.kind === 'sprig' ? 1.28 : 1)
  const angle = sticker.angle + (anchor?.angle ?? 0)
  const corner = rotate({ x: width / 2, y: height / 2 }, angle)
  const other = rotate({ x: width / 2, y: -height / 2 }, angle)
  const edgeX = Math.min(w / 2, Math.max(Math.abs(corner.x), Math.abs(other.x)))
  const edgeY = Math.min(h / 2, Math.max(Math.abs(corner.y), Math.abs(other.y)))
  return {
    x: clamp(
      anchor && offset ? anchor.x + offset.x : (sticker.x * w) / 100,
      edgeX,
      w - edgeX,
    ),
    y: clamp(
      anchor && offset ? anchor.y + offset.y : (sticker.y * h) / 100,
      edgeY,
      h - edgeY,
    ),
    width,
    height,
    angle,
  }
}
export function placeSticker(
  sticker: Sticker,
  point: Point,
  w: number,
  h: number,
  frames: Box[],
): Sticker {
  const index = frames.findLastIndex((frame) => contains(frame, point))
  const frame = frames[index]
  const absolute = frame ? relative(point, frame) : null
  const previousAngle =
    sticker.angle +
    (sticker.photo === undefined ? 0 : (frames[sticker.photo]?.angle ?? 0))
  return {
    ...sticker,
    x: clamp(
      frame && absolute
        ? (absolute.x / frame.width + 0.5) * 100
        : (point.x / w) * 100,
      0,
      100,
    ),
    y: clamp(
      frame && absolute
        ? (absolute.y / frame.height + 0.5) * 100
        : (point.y / h) * 100,
      0,
      100,
    ),
    angle: ((previousAngle - (frame?.angle ?? 0) + 540) % 360) - 180,
    photo: frame ? index : undefined,
  }
}
