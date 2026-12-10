export const stickerGroups = [
  {
    name: 'Flowers',
    items: [
      { id: 'daisy', glyph: '✿', name: 'Illustrated daisy' },
      { id: 'rose', glyph: '🌷', name: 'Tulip' },
      { id: 'blossom', glyph: '🌸', name: 'Blossom' },
    ],
  },
  {
    name: 'Hearts',
    items: [
      { id: 'heart', glyph: '♥', name: 'Paper heart' },
      { id: 'pink-heart', glyph: '💗', name: 'Pink heart' },
      { id: 'letter-heart', glyph: '💌', name: 'Love letter' },
    ],
  },
  {
    name: 'Stars',
    items: [
      { id: 'star', glyph: '✦', name: 'Paper star' },
      { id: 'sparkles', glyph: '✨', name: 'Sparkles' },
      { id: 'moon', glyph: '🌙', name: 'Crescent moon' },
    ],
  },
  {
    name: 'Animals',
    items: [
      { id: 'cat', glyph: '🐈', name: 'Cat' },
      { id: 'butterfly', glyph: '🦋', name: 'Butterfly' },
      { id: 'rabbit', glyph: '🐇', name: 'Rabbit' },
    ],
  },
  {
    name: 'Decorations',
    items: [
      { id: 'bow', glyph: '🎀', name: 'Ribbon' },
      { id: 'balloon', glyph: '🎈', name: 'Balloon' },
      { id: 'camera', glyph: '📷', name: 'Camera' },
    ],
  },
  {
    name: 'Food',
    items: [
      { id: 'strawberry', glyph: '🍓', name: 'Strawberry' },
      { id: 'cherries', glyph: '🍒', name: 'Cherries' },
      { id: 'coffee', glyph: '☕', name: 'Coffee' },
    ],
  },
  {
    name: 'Nature',
    items: [
      { id: 'sprig', glyph: '❧', name: 'Illustrated sprig' },
      { id: 'leaf', glyph: '🍃', name: 'Leaves' },
      { id: 'sun', glyph: '☀️', name: 'Sun' },
    ],
  },
  {
    name: 'Celebrations',
    items: [
      { id: 'cake', glyph: '🎂', name: 'Birthday cake' },
      { id: 'confetti', glyph: '🎉', name: 'Confetti' },
      { id: 'gift', glyph: '🎁', name: 'Wrapped gift' },
    ],
  },
] as const
export type StickerKind =
  | (typeof stickerGroups)[number]['items'][number]['id']
  | 'image'
export const stickerList = stickerGroups.flatMap((group) => [...group.items])
export const stickerGlyph = (kind: StickerKind) =>
  stickerList.find((item) => item.id === kind)?.glyph
export const stickerName = (kind: StickerKind) =>
  stickerList.find((item) => item.id === kind)?.name ?? 'Uploaded sticker'
