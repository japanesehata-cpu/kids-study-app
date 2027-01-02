import { useState } from 'react'
import { TOOLS, type Tool } from '../rules/tools'
import { POSES } from './motion/track'

export const ICONS = ['home', 'arrow', 'heart', 'sparkle', 'hand', 'note', 'note-off', 'paw', 'album'] as const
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

export const TOOL_EMOJI: Record<Tool, string> = { boat: '⛵', ring: '🛟', bridge: '🌉', stairs: '🧱', sprout: '🌱', umbrella: '☂️', slide: '🛝', balloon: '🎈' }

export const PICTURES = [
  ...POSES.map((pose) => `cat-${pose}`),
  ...TOOLS.map((tool) => `tool-${tool}`),
  'beanstalk', 'ground', 'water', 'cloud', 'drop', 'backdrop', 'house', 'mama-wave', 'mama-hug', 'flower',
  ...ICONS.map((icon) => `icon-${icon}`),
]

let kept: HTMLImageElement[] = []

/** Called on the start screen, so that the way home does not appear piece by piece. */
export function loadPictures(): void {
  if (kept.length > 0) return
  kept = PICTURES.map((name) => {
    const image = new Image()
    image.src = pictureUrl(name)
    return image
  })
}
