import { getContext } from '../lib/audio'
import { isSoundOn, onSettingsChange } from '../lib/settings'
import { ANIMALS, LANGS, nameOf, type Animal, type Lang } from '../rules/animals'

/** Kana are written as their code, because file names in kana differ between systems. */
export const letterVoice = (letter: string) => (/^[a-z]$/.test(letter) ? `en-${letter}` : `ja-${letter.codePointAt(0)!.toString(16)}`)
export const nameVoice = (animal: Animal, lang: Lang) => `${lang}-${animal}`

export const VOICES = [
  ...new Set(ANIMALS.flatMap((animal) => LANGS.flatMap((lang) => [nameVoice(animal, lang), ...[...nameOf(animal, lang)].map(letterVoice)]))),
]

const LETTERS = new Set(ANIMALS.flatMap((animal) => LANGS.flatMap((lang) => [...nameOf(animal, lang)].map(letterVoice))))

const files = new Map<string, Promise<ArrayBuffer | null>>()
const words = new Map<string, AudioBuffer>()
let speaking: AudioBufferSourceNode[] = []

/** Called on the start screen. A word that cannot load is skipped: the notes still sound. */
export function loadVoices(): void {
  if (files.size > 0 || typeof fetch === 'undefined') return
  for (const name of VOICES) {
    files.set(
      name,
      fetch(`${import.meta.env.BASE_URL}voice/${name}.m4a`)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null),
    )
  }
}

async function ready(name: string): Promise<AudioBuffer | null> {
  const known = words.get(name)
  if (known) return known
  const ctx = getContext()
  const data = await files.get(name)
  if (!ctx || !data) return null
  const word = await ctx.decodeAudioData(data.slice(0)).catch(() => null)
  if (word) words.set(name, word)
  return word
}

/** Called after the first touch, when the phone allows sound: makes the letters ready to play at
 * once. The names, most of which will not be heard this time, wait until they are needed. */
export function prepareVoices(): void {
  loadVoices()
  for (const name of files.keys()) if (LETTERS.has(name)) void ready(name)
}

function hush(): void {
  for (const source of speaking) {
    try {
      source.stop()
    } catch {
      // Had not started.
    }
  }
  speaking = []
}
onSettingsChange(() => {
  if (!isSoundOn()) hush()
})

let turn = 0

/** Says one after the other, in place of whatever is being said. */
export async function say(...names: string[]): Promise<void> {
  hush()
  const mine = ++turn
  const ctx = isSoundOn() ? getContext() : null
  if (!ctx || ctx.state !== 'running') return
  const sayable = names.every((name) => words.has(name)) ? names.map((name) => words.get(name)!) : await Promise.all(names.map(ready))
  // Something else may have been touched, or the sound switched off, in the meantime.
  if (mine !== turn || !isSoundOn()) return
  let at = ctx.currentTime
  for (const word of sayable) {
    if (!word) continue
    const source = ctx.createBufferSource()
    source.buffer = word
    source.connect(ctx.destination)
    source.start(at)
    speaking.push(source)
    at += word.duration + 0.12
  }
}
