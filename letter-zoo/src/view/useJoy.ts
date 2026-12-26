import { useAnimationControls } from 'framer-motion'
import type { Animal } from '../rules/animals'

interface Moves { y?: number[]; x?: number[]; rotate?: number[]; scaleX?: number[]; scaleY?: number[] }

const HOP: Moves = { y: [0, -42, 0, -28, 0], scaleY: [1, 1.08, 0.88, 1.05, 1] }
const ROCK: Moves = { rotate: [0, 12, -12, 12, -12, 0], x: [0, 10, -10, 10, -10, 0] }
const FLUTTER: Moves = { y: [0, -34, -24, -34, 0], scaleX: [1, 1.12, 0.96, 1.12, 1] }
const STRETCH: Moves = { scaleX: [1, 1.18, 0.94, 1.1, 1], scaleY: [1, 0.86, 1.1, 0.94, 1] }
const NOD: Moves = { rotate: [0, -14, 12, -8, 0], y: [0, -10, 0, -10, 0] }
const DASH: Moves = { x: [0, -20, 20, -14, 14, 0], y: [0, -10, 0, -10, 0, 0] }

/** Each animal moves in its own way. */
const JOY: Record<Animal, Moves> = {
  cat: NOD, dog: DASH, bee: FLUTTER, rabbit: HOP, chick: ROCK, pig: STRETCH, cow: NOD, goat: HOP, sheep: STRETCH, hen: FLUTTER,
  bear: STRETCH, deer: HOP, fox: DASH, owl: FLUTTER, panda: ROCK, crab: DASH, duck: ROCK, frog: HOP, seal: NOD, penguin: ROCK,
  tiger: DASH, zebra: HOP, lion: STRETCH, koala: NOD,
}

export function useJoy(animal: Animal) {
  const controls = useAnimationControls()
  return { controls, rejoice: () => void controls.start({ ...JOY[animal], transition: { duration: 0.8 } }) }
}
