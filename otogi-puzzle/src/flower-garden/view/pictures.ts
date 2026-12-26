import { useSyncExternalStore } from 'react'
import { GUESTS } from '../rules/guests'

const NAMES = [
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
  'rabbit',
  'bird',
  'kitten',
  'squirrel',
  'fawn',
  'unicorn',
  'note',
  'note__off',
  ...GUESTS,
] as const
export type PictureName = (typeof NAMES)[number]

export const pictureSrc = (name: PictureName) => `${import.meta.env.BASE_URL}images/flower-garden/${name}.png`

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
