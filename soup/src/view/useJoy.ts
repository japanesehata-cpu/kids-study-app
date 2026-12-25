import { useAnimationControls } from 'framer-motion'
import type { Species } from '../rules/friends'
import { playCry } from './sounds'

/** Each animal moves in its own way when touched. */
const JOY: Record<Species, { y?: number[]; x?: number[]; rotate?: number[]; scaleX?: number[]; scaleY?: number[] }> = {
  rabbit: { y: [0, -46, 0, -30, 0], scaleY: [1, 1.08, 0.88, 1.05, 1] },
  kitten: { rotate: [0, -16, 14, -10, 0], y: [0, -8, 0, -8, 0] },
  bear: { scaleX: [1, 1.18, 0.94, 1.1, 1], scaleY: [1, 0.86, 1.1, 0.94, 1] },
  squirrel: { x: [0, -22, 22, -14, 0], y: [0, -14, 0, -14, 0] },
  chick: { y: [0, -14, 0, -14, 0, -14, 0], rotate: [0, 8, -8, 8, -8, 6, 0] },
  unicorn: { rotate: [0, 360], y: [0, -34, 0] },
}

export function useJoy(species: Species) {
  const controls = useAnimationControls()
  const rejoice = () => {
    playCry(species)
    void controls.start({ ...JOY[species], transition: { duration: 0.8 } })
  }
  return { controls, rejoice }
}

export type Joy = ReturnType<typeof useJoy>
