import { getContext } from '../lib/audio'
import { isSoundOn } from '../lib/settings'
import { FRIENDS, type Friend } from '../rules/friends'

/** ココ says もういいかい、だれかな、どこかな、みいつけた and the names; もういいよ and ばあ come from the friends. */
const CALLS = ['ready', 'who', 'where', 'found', 'hidden-low', 'hidden-high', 'boo-low', 'boo-high'] as const
export type Word = (typeof CALLS)[number] | Friend
const WORDS: readonly Word[] = [...CALLS, ...FRIENDS]

/** The smaller ones have the higher voice. */
const HIGH: readonly Friend[] = [
  'rabbit', 'chick', 'kitten', 'puppy', 'squirrel', 'penguin',
  'strawberryFairy', 'flowerFairy', 'sunFairy', 'bubbleFairy', 'smallPrincess', 'shoemaker',
]
export const callOf = (friend: Friend, call: 'hidden' | 'boo') => `${call}-${HIGH.includes(friend) ? 'high' : 'low'}` as const

const files = new Map<Word, Promise<ArrayBuffer | null>>()
const words = new Map<Word, AudioBuffer>()
let speaking: AudioBufferSourceNode[] = []

/** Called on the start screen. A word that cannot load is skipped. */
export function loadVoice(): void {
  if (files.size > 0 || typeof fetch === 'undefined') return
  for (const word of WORDS) {
    files.set(
      word,
      fetch(`${import.meta.env.BASE_URL}voice/${word}.m4a`)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null),
    )
  }
}

/** Called after the first touch, when the phone allows sound: makes the words ready to play at once. */
export function prepareVoice(): void {
  loadVoice()
  const ctx = getContext()
  if (!ctx) return
  for (const [word, file] of files) {
    if (words.has(word)) continue
    void file
      .then((data) => data && ctx.decodeAudioData(data.slice(0)))
      .then((sound) => {
        if (sound) words.set(word, sound)
      })
      .catch(() => {})
  }
}

/** Says the words one after the other, breaking off whatever was being said. */
export function say(...what: Word[]): void {
  for (const source of speaking) {
    try {
      source.stop()
    } catch {
      // Had not started.
    }
  }
  speaking = []
  const ctx = isSoundOn() ? getContext() : null
  if (!ctx || ctx.state !== 'running') return
  let at = ctx.currentTime
  for (const word of what) {
    const sound = words.get(word)
    if (!sound) continue
    const source = ctx.createBufferSource()
    source.buffer = sound
    source.connect(ctx.destination)
    source.start(at)
    at += sound.duration + 0.06
    speaking.push(source)
  }
}
