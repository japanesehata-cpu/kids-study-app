import { useState } from 'react'
import { DROPS } from '../rules/colors'
import { FRIENDS } from '../rules/friends'
import { PARTS } from '../rules/orders'
import { WEARERS } from '../rules/people'

export const ICONS = ['home', 'arrow', 'heart', 'hand', 'note', 'note-off', 'dress', 'book', 'closet'] as const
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
  ...WEARERS.flatMap((wearer) => [`wearer-${wearer}`, ...PARTS.map((part) => `area-${wearer}-${part}`)]),
  ...DROPS.map((drop) => `bottle-${drop}`),
  'workshop', 'hall', 'flower', 'crown',
  ...FRIENDS.map((friend) => `friend-${friend}`),
  ...ICONS.map((icon) => `icon-${icon}`),
]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that a guest does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = PICTURES.map((name) => {
    const image = new Image()
    image.src = pictureUrl(name)
    return image
  })
}
