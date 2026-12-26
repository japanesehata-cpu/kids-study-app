import { useAnimationControls } from 'framer-motion'
import type { Animal } from '../rules/animals'

interface Moves { y?: number[]; x?: number[]; rotate?: number[]; scaleX?: number[]; scaleY?: number[] }

const HOP: Moves = { y: [0, -42, 0, -28, 0], scaleY: [1, 1.08, 0.88, 1.05, 1] }
const ROCK: Moves = { rotate: [0, 12, -12, 12, -12, 0], x: [0, 10, -10, 10, -10, 0] }
const FLUTTER: Moves = { y: [0, -34, -24, -34, 0], scaleX: [1, 1.12, 0.96, 1.12, 1] }
const STRETCH: Moves = { scaleX: [1, 1.18, 0.94, 1.1, 1], scaleY: [1, 0.86, 1.1, 0.94, 1] }
const NOD: Moves = { rotate: [0, -14, 12, -8, 0], y: [0, -10, 0, -10, 0] }
const DASH: Moves = { x: [0, -20, 20, -14, 14, 0], y: [0, -10, 0, -10, 0, 0] }

const SWIM: Moves = { x: [0, 22, -8, 14, 0], y: [0, -26, 6, -14, 0], rotate: [0, -10, 8, -6, 0] }

/** Each animal moves in its own way; any that is not here hops. */
const MOVERS: [Moves, Animal[]][] = [
  [ROCK, [
    'chick', 'panda', 'duck', 'penguin', 'hippo', 'elephant', 'turtle', 'octopus', 'starfish', 'beetle',
    'walrus', 'bear', 'armadillo', 'porcupine',
  ]],
  [FLUTTER, [
    'bee', 'hen', 'owl', 'sparrow', 'swallow', 'crow', 'bat', 'crane', 'flamingo', 'pelican',
    'dragonfly', 'firefly', 'cicada', 'parrot', 'toucan', 'eagle', 'hawk', 'pigeon', 'seagull', 'ladybug',
  ]],
  [STRETCH, [
    'pig', 'sheep', 'lion', 'snail', 'jellyfish', 'squid', 'mole', 'gorilla', 'yak', 'bison',
    'alpaca', 'llama', 'boar', 'camel',
  ]],
  [NOD, [
    'cat', 'cow', 'donkey', 'giraffe', 'seal', 'koala', 'sloth', 'tapir', 'rhino', 'moose',
    'reindeer', 'mantis', 'chameleon', 'crocodile', 'badger',
  ]],
  [DASH, [
    'dog', 'fox', 'crab', 'tiger', 'wolf', 'raccoon', 'ant', 'spider', 'lizard', 'hyena',
    'weasel', 'skunk', 'monkey', 'otter', 'platypus', 'shrimp',
  ]],
  [SWIM, [
    'dolphin', 'whale', 'shark', 'carp', 'tuna', 'eel', 'beluga', 'snake',
  ]],
]
const movesOf = (animal: Animal): Moves => MOVERS.find(([, animals]) => animals.includes(animal))?.[0] ?? HOP

export function useJoy(animal: Animal) {
  const controls = useAnimationControls()
  return { controls, rejoice: () => void controls.start({ ...movesOf(animal), transition: { duration: 0.8 } }) }
}
