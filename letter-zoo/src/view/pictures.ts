import { useState } from 'react'
import { ANIMALS, AREAS, type Animal, type Area } from '../rules/animals'

export const ICONS = ['home', 'arrow', 'heart', 'hand', 'note', 'note-off'] as const
export type Icon = (typeof ICONS)[number]

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`
export const animalPicture = (animal: Animal) => `animal-${animal}`
export const placeStyle = (area: Area) => ({ backgroundImage: `url(${pictureUrl(`place-${area}`)})` })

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

export const PICTURES = [...ICONS.map((icon) => `icon-${icon}`), 'flower', 'crown', ...ANIMALS.map(animalPicture), ...AREAS.map((area) => `place-${area}`)]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the game does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = PICTURES.map((name) => {
    const image = new Image()
    image.src = pictureUrl(name)
    return image
  })
}
