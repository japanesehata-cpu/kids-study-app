import { useAnimationControls } from 'framer-motion'
import { isSpecial, type Animal, type Species } from '../rules/friends'
import { playCry } from './sounds'

interface Moves { y?: number[]; x?: number[]; rotate?: number[]; scaleX?: number[]; scaleY?: number[] }

/** Each animal moves in its own way when touched. */
const JOY: Record<Animal, Moves> = {
  rabbit: { y: [0, -46, 0, -30, 0], scaleY: [1, 1.08, 0.88, 1.05, 1] },
  kitten: { rotate: [0, -16, 14, -10, 0], y: [0, -8, 0, -8, 0] },
  bear: { scaleX: [1, 1.18, 0.94, 1.1, 1], scaleY: [1, 0.86, 1.1, 0.94, 1] },
  squirrel: { x: [0, -22, 22, -14, 0], y: [0, -14, 0, -14, 0] },
  chick: { y: [0, -14, 0, -14, 0, -14, 0], rotate: [0, 8, -8, 8, -8, 6, 0] },
  unicorn: { rotate: [0, 360], y: [0, -34, 0] },
  penguin: { rotate: [0, 12, -12, 12, -12, 0], x: [0, 10, -10, 10, -10, 0] },
  owl: { y: [0, -34, -26, -34, 0], scaleX: [1, 1.12, 0.96, 1.12, 1] },
  sheep: { scaleX: [1, 1.12, 0.94, 1.1, 1], y: [0, 0, -30, 0, 0] },
  lion: { scaleX: [1, 1.16, 1.16, 1], scaleY: [1, 1.16, 1.16, 1], rotate: [0, -5, 5, 0] },
  dragon: { y: [0, -54, -40, -54, 0], rotate: [0, -8, 8, -8, 0] },
  puppy: { x: [0, -14, 14, -14, 14, 0], rotate: [0, 7, -7, 7, -7, 0] },
}
/** The special friends turn on their toes. */
const PIROUETTE: Moves = { scaleX: [1, -1, 1, -1, 1], y: [0, -20, -26, -20, 0] }

export function useJoy(species: Species) {
  const controls = useAnimationControls()
  const dance = () => {
    void controls.start({ ...(isSpecial(species) ? PIROUETTE : JOY[species]), transition: { duration: 0.8 } })
  }
  const rejoice = () => {
    playCry(species)
    dance()
  }
  return { controls, dance, rejoice }
}

export type Joy = ReturnType<typeof useJoy>
