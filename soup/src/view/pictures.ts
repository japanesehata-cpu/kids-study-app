import { useState } from 'react'
import { ANIMALS, SPECIALS } from '../rules/friends'
import { INGREDIENTS } from '../rules/ingredients'

/** The princess with nothing in the pot, with one to three things in it, and delighted. */
export const POSES = ['princess', 'princess-1', 'princess-2', 'princess-3', 'princess-joy']

export const ICONS = ['home', 'castle', 'note', 'note-off', 'arrow', 'heart', 'sparkle', 'hand'] as const
export type Icon = (typeof ICONS)[number]

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`

// Remembered for the whole visit, so that a missing picture is not asked for at every turn.
const missing = new Set<string>()

/** Everything in these pictures also exists as a drawing in code or as an emoji, for when one cannot load. */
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

const FRIENDS = [...ANIMALS.flatMap((animal) => [`friend-${animal}`, `friend-${animal}-areas`]), ...SPECIALS.map((special) => `friend-${special}`)]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the kitchen does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = [...POSES, 'pot', 'ladle', ...ICONS.map((icon) => `icon-${icon}`), 'kitchen', 'castle', ...INGREDIENTS, 'boot', ...FRIENDS].map((name) => {
    const image = new Image()
    // Masks are asked for with CORS. Loaded in any other way, they would be fetched once more, and
    // the animals would stand there without their colours until then.
    if (name.endsWith('-areas')) image.crossOrigin = 'anonymous'
    image.src = pictureUrl(name)
    return image
  })
}
