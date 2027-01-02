import { useState } from 'react'
import { CAKE_COLORS, TOPPINGS } from '../rules/cake'
import { ANIMALS, SPECIALS } from '../rules/guests'
import { COUNT_MAX, TREATS } from '../rules/treats'

export const ICONS = ['home', 'arrow', 'heart', 'sparkle', 'hand', 'note', 'note-off', 'bell'] as const
export type Icon = (typeof ICONS)[number]

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`

export const roomStyle = { backgroundImage: `url(${pictureUrl('room')})` }

// Remembered for the whole visit, so that a missing picture is not asked for at every turn.
const missing = new Set<string>()

/** Everything in these pictures also has a stand-in, for when one cannot load. */
export function usePicture(name: string) {
  const [, redraw] = useState(0)
  return {
    url: missing.has(name) ? null : pictureUrl(name),
    onError: () => {
      missing.add(name)
      redraw((n) => n + 1)
    },
  }
}

const NAMES = [
  'princess', 'princess-joy', 'room', 'plate', 'bubble',
  ...ICONS.map((icon) => `icon-${icon}`),
  ...TREATS,
  'star',
  ...TOPPINGS,
  ...Array.from({ length: COUNT_MAX }, (_, i) => `hand-${i + 1}`),
  ...CAKE_COLORS.map((color) => `cake-${color}`),
  ...ANIMALS.flatMap((animal) => [`friend-${animal}`, `friend-${animal}-areas`]),
  ...SPECIALS.map((special) => `friend-${special}`),
]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the party does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = [...new Set(NAMES)].map((name) => {
    const image = new Image()
    // Masks are asked for with CORS. Loaded in any other way, they would be fetched once more, and
    // the animals would stand there without their colours until then.
    if (name.endsWith('-areas')) image.crossOrigin = 'anonymous'
    image.src = pictureUrl(name)
    return image
  })
}
