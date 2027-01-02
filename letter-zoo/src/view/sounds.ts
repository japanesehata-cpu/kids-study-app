import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import type { Animal } from '../rules/animals'

/** Climbs with every letter, softly enough for the voice to be heard. */
export function playLetter(count: number): void {
  playTones([bell(3 + count, 0, 0.35, 0.05)])
}

/** The letters let go: a soft shake, and nothing that sounds like "wrong". */
export function playLetGo(): void {
  playTones([{ freq: 420, to: 360, length: 0.1, volume: 0.06, type: 'triangle' }, { freq: 420, to: 360, at: 0.12, length: 0.1, volume: 0.05, type: 'triangle' }])
}

/** "Hm!": somewhere in the middle of a name. */
export function playNear(): void {
  playTones([{ freq: 520, to: 700, length: 0.12, volume: 0.08, type: 'triangle' }, { freq: 620, to: 880, at: 0.14, length: 0.16, volume: 0.08, type: 'triangle' }])
}

export function playFidget(): void {
  playTones([0, 0.1, 0.2].map((at, i) => ({ freq: 700 + (i % 2) * 90, to: 760, at, length: 0.07, volume: 0.05, type: 'triangle' as const })))
}

export function playFound(animal: Animal): void {
  hushBgm(2.2)
  playTones([8, 10, 12, 15].map((n, i) => bell(n, i * 0.07, i === 3 ? 0.9 : 0.35, 0.07)))
  playCry(animal, 1.5)
}

export function playTurn(): void {
  playTones([5, 7, 9, 10, 12].map((n, i) => bell(n, i * 0.08, 0.4, 0.06)))
}

/** One more on the pile, a step higher each time; brighter for those found without help. */
export function playCount(step: number, alone: boolean): void {
  playTones([bell(4 + step, 0, 0.4, 0.1), ...(alone ? [bell(11 + step, 0.05, 0.35, 0.035)] : [])])
}

export function playTotal(record: boolean): void {
  playTones([5, 7, 9].map((n, i) => bell(n, i * 0.09, 0.8, 0.09)))
  if (record) playTones([12, 16, 19, 21, 24].map((n, i) => bell(n, 0.35 + i * 0.08, 0.9, 0.06)))
}

/** Somebody jumps into the zoo for the first time. */
export function playMoveIn(): void {
  playTones([5, 9, 12, 16].map((n, i) => bell(n, i * 0.07, 0.5, 0.07)))
}

export function playArrival(): void {
  hushBgm(3)
  playTones([7, 9, 10, 12, 14, 12, 15].map((n, i) => bell(n, i * 0.14, i === 6 ? 1.4 : 0.4, 0.1)))
}

export function playCry(animal: Animal, at = 0): void {
  playTones(cryOf(animal).map((t) => ({ ...t, at: (t.at ?? 0) + at })))
}

const tri = (freq: number, to: number, at: number, length: number, volume = 0.1): Tone => ({ freq, to, at, length, volume, type: 'triangle' })

// Gentle cries, all synthesized; none of them sounds sad.
const CRIES = {
  rabbit: [{ freq: 900, to: 1250, length: 0.09, volume: 0.09 }, { freq: 950, to: 1350, at: 0.13, length: 0.1, volume: 0.09 }],
  cat: [tri(620, 940, 0, 0.16, 0.08), tri(940, 560, 0.15, 0.26, 0.08)],
  dog: [tri(480, 760, 0, 0.08, 0.11), tri(480, 780, 0.16, 0.09, 0.11)],
  bee: [0, 0.07, 0.14, 0.21, 0.28].map((at) => tri(310, 340, at, 0.07, 0.08)),
  chick: [{ freq: 1700, to: 2200, length: 0.07, volume: 0.06 }, { freq: 1700, to: 2300, at: 0.14, length: 0.08, volume: 0.06 }],
  pig: [tri(260, 340, 0, 0.09, 0.12), tri(260, 360, 0.14, 0.1, 0.12), tri(280, 380, 0.3, 0.1, 0.1)],
  cow: [tri(230, 290, 0, 0.2, 0.13), tri(290, 220, 0.2, 0.4, 0.13)],
  goat: [0, 0.08, 0.16, 0.24, 0.32].map((at) => tri(620, 540, at, 0.08, 0.08)),
  sheep: [0, 0.09, 0.18, 0.27].map((at) => tri(560, 500, at, 0.09, 0.08)),
  hen: [tri(620, 700, 0, 0.07), tri(620, 700, 0.12, 0.07), tri(660, 980, 0.26, 0.2)],
  bear: [tri(250, 330, 0, 0.18, 0.13), tri(330, 240, 0.2, 0.24, 0.13)],
  deer: [{ freq: 760, to: 900, length: 0.12, volume: 0.09 }, { freq: 900, to: 820, at: 0.13, length: 0.18, volume: 0.09 }],
  fox: [tri(560, 900, 0, 0.1), tri(600, 960, 0.16, 0.12)],
  owl: [{ freq: 440, to: 410, length: 0.14, volume: 0.13 }, { freq: 460, to: 390, at: 0.24, length: 0.34, volume: 0.13 }],
  panda: [tri(330, 420, 0, 0.14, 0.12), tri(420, 380, 0.16, 0.2, 0.12)],
  crab: [0, 0.09, 0.24, 0.33].map((at) => ({ freq: 1300, to: 1500, at, length: 0.04, volume: 0.07 })),
  duck: [tri(420, 340, 0, 0.12, 0.1), tri(430, 340, 0.17, 0.13, 0.1)],
  frog: [tri(240, 380, 0, 0.1, 0.12), tri(240, 400, 0.16, 0.12, 0.12)],
  seal: [tri(360, 520, 0, 0.12, 0.11), tri(360, 540, 0.18, 0.14, 0.11)],
  penguin: [tri(520, 640, 0, 0.1, 0.09), tri(480, 700, 0.14, 0.16, 0.09)],
  tiger: [tri(240, 400, 0, 0.2, 0.12), tri(400, 280, 0.2, 0.26, 0.12)],
  zebra: [0, 0.1, 0.2].map((at, i) => tri(700 + i * 60, 900 + i * 60, at, 0.09, 0.09)),
  lion: [tri(220, 420, 0, 0.22, 0.12), tri(420, 260, 0.2, 0.3, 0.12)],
  koala: [tri(380, 440, 0, 0.18, 0.1), tri(440, 360, 0.2, 0.22, 0.1)],
} satisfies Partial<Record<Animal, Tone[]>>

/** The others borrow the cry of one of these, higher or lower. */
const LIKE: Record<Exclude<Animal, keyof typeof CRIES>, [keyof typeof CRIES, number]> = {
  ant: ['crab', 1.2], ladybug: ['crab', 1.35], mouse: ['chick', 1.1], sparrow: ['chick', 0.9], swallow: ['chick', 1.15],
  horse: ['zebra', 0.75], donkey: ['cow', 1.4], alpaca: ['goat', 0.85], mole: ['pig', 1.3], crow: ['duck', 1.2],
  squirrel: ['rabbit', 1.3], raccoon: ['fox', 0.8], wolf: ['dog', 0.7], boar: ['pig', 0.8], bat: ['chick', 1.3],
  turtle: ['panda', 1.2], otter: ['seal', 1.4], crane: ['hen', 0.9], flamingo: ['duck', 0.85], pelican: ['duck', 0.7],
  carp: ['frog', 1.5], platypus: ['duck', 1.4], beetle: ['bee', 0.75], mantis: ['crab', 0.8], cricket: ['goat', 2.2],
  dragonfly: ['bee', 1.2], firefly: ['deer', 1.7], spider: ['crab', 1], cicada: ['sheep', 2], snail: ['panda', 1.5],
  lizard: ['crab', 0.9], snake: ['bee', 1.6], dolphin: ['deer', 2], whale: ['owl', 0.6], shark: ['bear', 0.9],
  octopus: ['frog', 1.2], squid: ['frog', 1.7], starfish: ['deer', 1.4], jellyfish: ['owl', 1.5], shrimp: ['crab', 1.6],
  tuna: ['frog', 0.9], eel: ['koala', 0.9], elephant: ['hen', 0.7], giraffe: ['koala', 0.8], hippo: ['cow', 0.85],
  rhino: ['cow', 0.95], camel: ['cow', 1.15], hyena: ['fox', 0.9], gazelle: ['deer', 0.9], armadillo: ['pig', 1.5],
  monkey: ['penguin', 1.4], gorilla: ['bear', 0.8], crocodile: ['lion', 0.9], parrot: ['hen', 1.3], toucan: ['duck', 1.6],
  sloth: ['koala', 0.9], chameleon: ['panda', 1.3], tapir: ['pig', 1.8], eagle: ['fox', 1.6], hawk: ['fox', 1.9],
  pigeon: ['owl', 1.2], quail: ['chick', 0.8], badger: ['bear', 1.3], weasel: ['rabbit', 1.1], skunk: ['pig', 1.6],
  porcupine: ['pig', 1.7], llama: ['sheep', 0.85], chinchilla: ['rabbit', 1.2], walrus: ['seal', 0.7], reindeer: ['deer', 0.7],
  moose: ['cow', 0.8], yak: ['cow', 0.9], seagull: ['cat', 1.5], bison: ['bear', 0.7], lynx: ['cat', 0.8],
  beluga: ['deer', 1.8],
}

function cryOf(animal: Animal): Tone[] {
  if (animal in CRIES) return CRIES[animal as keyof typeof CRIES]
  const [other, pitch] = LIKE[animal as keyof typeof LIKE]
  return CRIES[other].map((t: Tone) => ({ ...t, freq: t.freq * pitch, ...(t.to && { to: t.to * pitch }) }))
}
