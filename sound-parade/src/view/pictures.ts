import { useState } from 'react'
import { PLACES } from '../rules/company'
import { FRIENDS, INSTRUMENTS } from '../rules/members'

export const ICONS = ['home', 'arrow', 'heart', 'sparkle', 'hand', 'note', 'note-off'] as const
export type Icon = (typeof ICONS)[number]

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`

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

export const PICTURES = [
  'conductor-up', 'conductor-down', 'conductor-joy', 'music-box', 'flower',
  ...PLACES.map((place) => `place-${place}`),
  ...INSTRUMENTS.map((instrument) => `instrument-${instrument}`),
  ...FRIENDS.flatMap((friend) => [`friend-${friend}`, `friend-${friend}-areas`]),
  ...ICONS.map((icon) => `icon-${icon}`),
]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the parade does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = PICTURES.map((name) => {
    const image = new Image()
    // Masks are asked for with CORS. Loaded in any other way, they would be fetched once more, and
    // the animals would stand there without their colours until then.
    if (name.endsWith('-areas')) image.crossOrigin = 'anonymous'
    image.src = pictureUrl(name)
    return image
  })
}
