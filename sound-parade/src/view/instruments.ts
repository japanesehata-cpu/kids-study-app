import { getContext, getRoom, noteFreq } from '../lib/audio'
import { isSoundOn } from '../lib/settings'
import { INSTRUMENTS, type Instrument } from '../rules/members'
import { EIGHTH_SECONDS, RECORDED, type Note, type Pitch } from '../rules/score'

export const SOUNDS = INSTRUMENTS.flatMap((instrument) => (RECORDED[instrument] ?? ['low', 'mid', 'high']).map((pitch) => `${instrument}-${pitch}`))

const files = new Map<string, Promise<ArrayBuffer | null>>()
const sounds = new Map<string, AudioBuffer>()
/** The recordings keep well below full scale, so that several together do not distort. */
const VOLUME = 1.5

/** Called on the start screen. */
export function loadInstruments(): void {
  if (files.size > 0 || typeof fetch === 'undefined') return
  for (const name of SOUNDS) {
    files.set(
      name,
      fetch(`${import.meta.env.BASE_URL}sounds/${name}.wav`)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null),
    )
  }
}

/** Called after the first touch, when the phone allows sound: makes them ready to play at once. */
export function prepareInstruments(): Promise<unknown> {
  loadInstruments()
  const ctx = getContext()
  if (!ctx) return Promise.resolve()
  return Promise.all(
    [...files].map(([name, file]) =>
      sounds.has(name)
        ? null
        : file
            .then((data) => data && ctx.decodeAudioData(data.slice(0)))
            .then((sound) => {
              if (sound) sounds.set(name, sound)
            })
            .catch(() => {}),
    ),
  )
}

const midiFreq = (midi: number) => noteFreq(midi - 69)

function sound(ctx: BaseAudioContext, out: AudioNode, instrument: Instrument, pitch: Pitch, volume: number, time: number): void {
  const recorded = RECORDED[instrument]
  const nearest = typeof pitch === 'number' && recorded ? recorded.reduce((a, b) => (Math.abs(b - pitch) < Math.abs(a - pitch) ? b : a)) : pitch
  const buffer = sounds.get(`${instrument}-${nearest}`)
  const gain = ctx.createGain()
  gain.connect(out)
  if (buffer) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    if (typeof pitch === 'number' && typeof nearest === 'number') source.playbackRate.value = 2 ** ((pitch - nearest) / 12)
    gain.gain.value = volume * VOLUME
    source.connect(gain)
    source.start(time)
    return
  }
  // It could not be loaded: a plain tone keeps the game going.
  const osc = ctx.createOscillator()
  osc.type = 'triangle'
  osc.frequency.value = typeof pitch === 'number' ? midiFreq(pitch) : { low: 160, mid: 240, high: 340 }[pitch]
  gain.gain.setValueAtTime(volume * 0.16, time)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.4)
  osc.connect(gain)
  osc.start(time)
  osc.stop(time + 0.42)
}

/** Hands all the notes to the audio clock at once, which keeps the beat better than any timer
 * of the page. Returns how to stop them. */
export function playNotes(notes: Note[], delay = 0): () => void {
  if (!isSoundOn()) return () => {}
  const ctx = getContext()
  // Skipped rather than queued while stopped: a burst of late sounds is worse than silence.
  if (!ctx || ctx.state !== 'running') return () => {}
  const out = ctx.createGain()
  out.connect(getRoom(ctx))
  const start = ctx.currentTime + delay
  for (const { at, instrument, pitch, volume } of notes) sound(ctx, out, instrument, pitch, volume, start + at * EIGHTH_SECONDS)
  return () => {
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
    setTimeout(() => out.disconnect(), 400)
  }
}

/** What is heard, echo and limiter included, as numbers for checking. */
export async function renderNotes(notes: Note[], seconds: number): Promise<AudioBuffer> {
  await prepareInstruments()
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * 44100), 44100)
  for (const { at, instrument, pitch, volume } of notes) sound(ctx, getRoom(ctx), instrument, pitch, volume, at * EIGHTH_SECONDS)
  return ctx.startRendering()
}
