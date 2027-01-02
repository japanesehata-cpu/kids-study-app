import { useState } from 'react'
import { ANIMALS, SNACK_OF, SPECIALS } from '../rules/friends'
import { COVERS } from '../rules/rounds'

export const ICONS = ['home', 'arrow', 'heart', 'sparkle', 'hand', 'note', 'note-off'] as const
export type Icon = (typeof ICONS)[number]

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`

export const forestStyle = { backgroundImage: `url(${pictureUrl('forest')})` }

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
  'princess', 'princess-joy', 'princess-count', 'forest', 'cloth', 'flower',
  ...ICONS.map((icon) => `icon-${icon}`),
  ...COVERS.map((cover) => `cover-${cover}`),
  ...Object.values(SNACK_OF),
  ...ANIMALS.flatMap((animal) => [`friend-${animal}`, `friend-${animal}-areas`]),
  ...SPECIALS.map((special) => `friend-${special}`),
]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the forest does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = NAMES.map((name) => {
    const image = new Image()
    // Masks are asked for with CORS. Loaded in any other way, they would be fetched once more, and
    // the animals would stand there without their colours until then.
    if (name.endsWith('-areas')) image.crossOrigin = 'anonymous'
    image.src = pictureUrl(name)
    return image
  })
}
