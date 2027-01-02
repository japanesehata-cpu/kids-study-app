import type { ReactNode } from 'react'
import { pictureSrc, usePictureMissing, type PictureName } from './pictures'

interface Props {
  name: PictureName
  x?: number
  y?: number
  width: number
  height: number
  clipPath?: string
  preserveAspectRatio?: string
  /** Drawn instead when the picture cannot be loaded (docs/architecture.md 4). */
  children: ReactNode
}

/** A character's picture, for use inside an <svg>. */
export function Picture({ name, children, ...place }: Props) {
  return usePictureMissing(name) ? children : <image href={pictureSrc(name)} {...place} />
}
