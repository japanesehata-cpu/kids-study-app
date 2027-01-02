import { useState } from 'react'
import { ANIMALS, GIFTS, ORNAMENTS, SPECIALS, type Friend } from '../rules/town'

export const ICONS = ['home', 'arrow', 'heart', 'hand', 'note', 'note-off', 'sparkle'] as const
export type Icon = (typeof ICONS)[number]
export const POSES = ['stand', 'hop', 'wet', 'dizzy', 'wobble', 'wonder', 'fly', 'joy'] as const
export type Pose = (typeof POSES)[number]
export const HOUSES = ['pink', 'mushroom', 'blue', 'tree', 'strawberry', 'lavender', 'pumpkin', 'castle'] as const
export type House = (typeof HOUSES)[number]

export const HOUSE_OF: Record<Friend, House> = {
  rabbit: 'pink', chick: 'mushroom', flowerFairy: 'tree', bear: 'pumpkin',
  puppy: 'blue', squirrel: 'tree', strawberryFairy: 'strawberry', penguin: 'lavender',
  sheep: 'pink', owl: 'tree', starWizard: 'lavender', grapeWitch: 'mushroom',
  lion: 'pumpkin', dragon: 'blue', sunFairy: 'strawberry', shoemaker: 'mushroom',
  unicorn: 'lavender', mermaid: 'blue', bubbleFairy: 'mushroom', ballerina: 'pink',
  angel: 'blue', rainbowQueen: 'lavender', smallPrincess: 'pink', coco: 'castle',
}

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`
export const placeStyle = (name: 'meadow' | 'night') => ({ backgroundImage: `url(${pictureUrl(name)})` })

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
  ...ICONS.map((icon) => `icon-${icon}`),
  ...POSES.map((pose) => `cat-${pose}`),
  ...GIFTS.map((gift) => `gift-${gift}`),
  'meadow', 'night', 'pond', 'rock', 'wand',
  ...HOUSES.map((house) => `house-${house}`),
  ...ORNAMENTS,
  ...ANIMALS.flatMap((animal) => [`friend-${animal}`, `friend-${animal}-areas`]),
  ...SPECIALS.map((special) => `friend-${special}`),
]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the game does not appear piece by piece. */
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
