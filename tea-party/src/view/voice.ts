import { getContext } from '../lib/audio'
import { isSoundOn } from '../lib/settings'
import { COUNT_MAX } from '../rules/treats'

const files: (Promise<ArrayBuffer | null> | undefined)[] = []
const words: (AudioBuffer | undefined)[] = []
let speaking: AudioBufferSourceNode | null = null

/** Called on the start screen. A word that cannot load is skipped: the notes still climb. */
export function loadVoice(): void {
  if (files.length > 0 || typeof fetch === 'undefined') return
  for (let n = 1; n <= COUNT_MAX; n++) {
    files[n] = fetch(`${import.meta.env.BASE_URL}voice/${n}.wav`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null)
  }
}

/** Called after the first touch, when the phone allows sound: makes the words ready to play at once. */
export function prepareVoice(): void {
  loadVoice()
  const ctx = getContext()
  if (!ctx) return
  files.forEach((file, n) => {
    if (words[n]) return
    void file
      ?.then((data) => data && ctx.decodeAudioData(data.slice(0)))
      .then((word) => {
        if (word) words[n] = word
      })
      .catch(() => {})
  })
}

/** Says a number from 1 to 5; the others have no word here (docs/functional-design.md 3.2). */
export function sayCount(n: number): void {
  try {
    speaking?.stop()
  } catch {
    // Had not started.
  }
  speaking = null
  const word = words[n]
  const ctx = isSoundOn() && word ? getContext() : null
  if (!ctx || !word || ctx.state !== 'running') return
  const source = ctx.createBufferSource()
  source.buffer = word
  source.connect(ctx.destination)
  source.start()
  speaking = source
}
