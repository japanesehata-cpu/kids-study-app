import { getContext } from '../lib/audio'
import { isSoundOn, onSettingsChange } from '../lib/settings'
import { ANIMALS, LANGS, nameOf, type Animal, type Lang } from '../rules/animals'

/** Kana are written as their code, because file names in kana differ between systems. */
export const letterVoice = (letter: string) => (/^[a-z]$/.test(letter) ? `en-${letter}` : `ja-${letter.codePointAt(0)!.toString(16)}`)
export const nameVoice = (animal: Animal, lang: Lang) => `${lang}-${animal}`

export const VOICES = [
  ...new Set(ANIMALS.flatMap((animal) => LANGS.flatMap((lang) => [nameVoice(animal, lang), ...[...nameOf(animal, lang)].map(letterVoice)]))),
]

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

/** Called after the first touch, when the phone allows sound: makes the words ready to play at once. */
export function prepareVoices(): void {
  loadVoices()
  const ctx = getContext()
  if (!ctx) return
  for (const [name, file] of files) {
    if (words.has(name)) continue
    void file
      .then((data) => data && ctx.decodeAudioData(data.slice(0)))
      .then((word) => {
        if (word) words.set(name, word)
      })
      .catch(() => {})
  }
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

/** Says one after the other, in place of whatever is being said. */
export function say(...names: string[]): void {
  hush()
  const ctx = isSoundOn() ? getContext() : null
  if (!ctx || ctx.state !== 'running') return
  let at = ctx.currentTime
  for (const name of names) {
    const word = words.get(name)
    if (!word) continue
    const source = ctx.createBufferSource()
    source.buffer = word
    source.connect(ctx.destination)
    source.start(at)
    speaking.push(source)
    at += word.duration + 0.12
  }
}
