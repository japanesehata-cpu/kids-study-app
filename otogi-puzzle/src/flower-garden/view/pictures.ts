import { useSyncExternalStore } from 'react'
import { GUESTS } from '../rules/guests'
import { PLACES, RESIDENTS, type ResidentId } from '../rules/residents'

/** Made for this game in Gemini and kept as they were. */
const PNGS = [
  'lulu',
  'coco',
  'coco__cue',
  'coco__joy',
  'bud__face',
  'flower__face',
  'star__face',
  'princess__face',
  'mogu',
  'hira',
  'rainbow',
  'sleeper',
  'note',
  'note__off',
  ...GUESTS,
] as const
/** The first residents, from before the others joined them. */
const PNG_RESIDENTS: readonly ResidentId[] = ['rabbit', 'bird', 'kitten', 'squirrel', 'fawn', 'unicorn']
const WEBPS = ['icon-home', 'icon-hand', 'icon-arrow', 'crown', ...PLACES] as const
export type PictureName = (typeof PNGS)[number] | (typeof WEBPS)[number] | ResidentId
const NAMES: readonly PictureName[] = [...PNGS, ...WEBPS, ...RESIDENTS]
const isPng = (name: PictureName) => [...PNGS, ...PNG_RESIDENTS].some((other) => other === name)

export const pictureSrc = (name: PictureName) => `${import.meta.env.BASE_URL}images/flower-garden/${name}.${isPng(name) ? 'png' : 'webp'}`

const failed = new Set<PictureName>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Fetched as soon as the app opens and held on to, so a piece never appears without its face.
export const preloaded = NAMES.map((name) => {
  const image = new Image()
  image.onerror = () => {
    failed.add(name)
    listeners.forEach((listener) => listener())
  }
  image.src = pictureSrc(name)
  return image
})

export function usePictureMissing(name: PictureName): boolean {
  return useSyncExternalStore(subscribe, () => failed.has(name))
}
