export const stickerGroups = [
  {
    name: 'Flowers',
    items: [
      { id: 'daisy', glyph: '✿', name: 'Illustrated daisy' },
      { id: 'rose', glyph: '🌷', name: 'Tulip' },
      { id: 'blossom', glyph: '🌸', name: 'Blossom' },
      { id: 'sunflower', glyph: '🌻', name: 'Sunflower' },
      { id: 'bouquet', glyph: '💐', name: 'Bouquet' },
      { id: 'hibiscus', glyph: '🌺', name: 'Hibiscus' },
      { id: 'lotus', glyph: '🪷', name: 'Lotus' },
    ],
  },
  {
    name: 'Hearts',
    items: [
      { id: 'heart', glyph: '♥', name: 'Paper heart' },
      { id: 'pink-heart', glyph: '💗', name: 'Pink heart' },
      { id: 'letter-heart', glyph: '💌', name: 'Love letter' },
      { id: 'white-heart', glyph: '🤍', name: 'White heart' },
      { id: 'two-hearts', glyph: '💕', name: 'Two hearts' },
      { id: 'heart-arrow', glyph: '💘', name: 'Cupid heart' },
      { id: 'ribbon-heart', glyph: '💝', name: 'Ribbon heart' },
    ],
  },
  {
    name: 'Stars',
    items: [
      { id: 'star', glyph: '✦', name: 'Paper star' },
      { id: 'sparkles', glyph: '✨', name: 'Sparkles' },
      { id: 'moon', glyph: '🌙', name: 'Crescent moon' },
      { id: 'shooting-star', glyph: '🌠', name: 'Shooting star' },
      { id: 'planet', glyph: '🪐', name: 'Ringed planet' },
      { id: 'comet', glyph: '☄️', name: 'Comet' },
      { id: 'rainbow', glyph: '🌈', name: 'Rainbow' },
    ],
  },
  {
    name: 'Animals',
    items: [
      { id: 'cat', glyph: '🐈', name: 'Cat' },
      { id: 'butterfly', glyph: '🦋', name: 'Butterfly' },
      { id: 'rabbit', glyph: '🐇', name: 'Rabbit' },
      { id: 'bunny', glyph: '🐰', name: 'Bunny face' },
      { id: 'fox', glyph: '🦊', name: 'Fox' },
      { id: 'bear', glyph: '🐻', name: 'Bear' },
      { id: 'bee', glyph: '🐝', name: 'Honey bee' },
    ],
  },
  {
    name: 'Decorations',
    items: [
      { id: 'bow', glyph: '🎀', name: 'Ribbon' },
      { id: 'balloon', glyph: '🎈', name: 'Balloon' },
      { id: 'camera', glyph: '📷', name: 'Camera' },
      { id: 'thread', glyph: '🧵', name: 'Spool of thread' },
      { id: 'candle', glyph: '🕯️', name: 'Candle' },
      { id: 'postcard', glyph: '💮', name: 'Flower stamp' },
      { id: 'music', glyph: '🎶', name: 'Music notes' },
    ],
  },
  {
    name: 'Food',
    items: [
      { id: 'strawberry', glyph: '🍓', name: 'Strawberry' },
      { id: 'cherries', glyph: '🍒', name: 'Cherries' },
      { id: 'coffee', glyph: '☕', name: 'Coffee' },
      { id: 'croissant', glyph: '🥐', name: 'Croissant' },
      { id: 'cookie', glyph: '🍪', name: 'Cookie' },
      { id: 'peach', glyph: '🍑', name: 'Peach' },
      { id: 'boba', glyph: '🧋', name: 'Bubble tea' },
    ],
  },
  {
    name: 'Nature',
    items: [
      { id: 'sprig', glyph: '❧', name: 'Illustrated sprig' },
      { id: 'leaf', glyph: '🍃', name: 'Leaves' },
      { id: 'sun', glyph: '☀️', name: 'Sun' },
      { id: 'autumn-leaf', glyph: '🍁', name: 'Autumn leaf' },
      { id: 'mushroom', glyph: '🍄', name: 'Mushroom' },
      { id: 'shell', glyph: '🐚', name: 'Shell' },
      { id: 'wave', glyph: '🌊', name: 'Ocean wave' },
    ],
  },
  {
    name: 'Celebrations',
    items: [
      { id: 'cake', glyph: '🎂', name: 'Birthday cake' },
      { id: 'confetti', glyph: '🎉', name: 'Confetti' },
      { id: 'gift', glyph: '🎁', name: 'Wrapped gift' },
      { id: 'cupcake', glyph: '🧁', name: 'Cupcake' },
      { id: 'fireworks', glyph: '🎆', name: 'Fireworks' },
      { id: 'party-popper', glyph: '🎊', name: 'Confetti ball' },
      { id: 'toast', glyph: '🥂', name: 'A toast' },
    ],
  },
  {
    name: 'Travel',
    items: [
      { id: 'suitcase', glyph: '🧳', name: 'Suitcase' },
      { id: 'plane', glyph: '✈️', name: 'Airplane' },
      { id: 'compass', glyph: '🧭', name: 'Compass' },
      { id: 'mountains', glyph: '🏔️', name: 'Snowy mountain' },
      { id: 'beach', glyph: '🏖️', name: 'Beach umbrella' },
      { id: 'map', glyph: '🗺️', name: 'Map' },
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
