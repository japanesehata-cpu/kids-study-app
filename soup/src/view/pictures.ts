import { useState } from 'react'
import { INGREDIENTS } from '../rules/ingredients'

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`

// Remembered for the whole visit, so that a missing picture is not asked for at every turn.
const missing = new Set<string>()

/** Everything in these pictures also exists as a drawing in code, for when one cannot load. */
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

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the kitchen does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = ['princess', 'kitchen', 'castle', ...INGREDIENTS].map((name) => {
    const image = new Image()
    image.src = pictureUrl(name)
    return image
  })
}
