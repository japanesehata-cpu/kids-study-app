import { useState } from 'react'
import { ANIMALS, ISLANDS, ORNAMENTS, SPECIALS, type Island } from '../rules/islands'

export const ICONS = ['home', 'arrow', 'heart', 'hand', 'note', 'note-off'] as const
export type Icon = (typeof ICONS)[number]
export const MANES = ['pink', 'blue'] as const
export type Mane = (typeof MANES)[number]
export const POSES = ['run1', 'run2', 'look', 'joy'] as const
export type Pose = (typeof POSES)[number]

export const pictureUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`
export const skyStyle = { backgroundImage: `url(${pictureUrl('sky')})` }

/** Islands that have no picture yet. Take one out of here when its picture is in public/images/. */
const UNDRAWN: readonly Island[] = ['flower', 'spring', 'fruit', 'sunset', 'star']
const HILLS: Record<Island, string> = { flower: '#c9ebb9', spring: '#a9e2dc', fruit: '#ffd9a0', sunset: '#ffbfae', star: '#cdbff2' }

/** A hill in the colour of the island, under the sky, stands in for a picture that is not there. */
export const islandStyle = (island: Island) => ({
  backgroundImage: [
    ...(UNDRAWN.includes(island) ? [] : [`url(${pictureUrl(`island-${island}`)})`]),
    `radial-gradient(115% 74% at 50% 104%, ${HILLS[island]} 99.2%, #7b5444 99.3% 99.9%, transparent 100%)`,
    `url(${pictureUrl('sky')})`,
  ].join(', '),
})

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
  ...MANES.flatMap((mane) => POSES.map((pose) => `unicorn-${mane}-${pose}`)),
  'piece-straight', 'piece-curve', 'piece-end', 'castle', 'castle-open', 'cloud', 'star', 'sky',
  ...ISLANDS.filter((island) => !UNDRAWN.includes(island)).map((island) => `island-${island}`),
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
    image.src = pictureUrl(name)
    return image
  })
}
