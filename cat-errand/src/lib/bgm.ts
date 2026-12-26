import { getContext, getRoom, noteFreq } from './audio'
import { isSoundOn, onSettingsChange } from './settings'

/* An original little march on tiptoe for a music box, synthesized so there is no file to
 * download. 16 bars of 4/4 (A A' B A'') at a walking pace: about 38 seconds before it repeats. */

const SECONDS_PER_BEAT = 60 / 100
const BEATS_PER_BAR = 4
const VOLUME = 0.13
/** While a fanfare plays. */
const HUSHED = 0.03
const LOOKAHEAD = 0.4

// Semitones from A4. Chords are [bass, middle, top], kept high enough for a phone's speaker,
// which hardly plays anything below 200 Hz.
const CHORDS = {
  F: [-16, -12, -9],
  Dm: [-19, -12, -7],
  Bb: [-11, -7, -4],
  C: [-21, -14, -9],
  Gm: [-14, -11, -7],
  Am: [-12, -9, -5],
} satisfies Record<string, [number, number, number]>

type Bar = [chord: keyof typeof CHORDS, ...melody: [semitone: number, beats: number][]]

const SONG: Bar[] = [
  // A: up on tiptoe, and a look around
  ['F', [3, 1], [8, 1], [12, 1], [8, 1]],
  ['Dm', [5, 1], [8, 1], [12, 2]],
  ['Bb', [13, 1], [12, 0.5], [10, 0.5], [8, 1], [5, 1]],
  ['C', [7, 1], [10, 1], [7, 2]],
  // A'
  ['F', [3, 1], [8, 1], [12, 1], [15, 1]],
  ['Am', [12, 1], [8, 1], [12, 2]],
  ['Gm', [13, 1], [12, 0.5], [10, 0.5], [5, 1], [10, 1]],
  ['C', [7, 1], [3, 1], [7, 2]],
  // B
  ['Bb', [5, 1.5], [8, 0.5], [13, 1], [8, 1]],
  ['F', [12, 1.5], [8, 0.5], [3, 2]],
  ['Gm', [5, 1.5], [10, 0.5], [13, 1], [10, 1]],
  ['C', [12, 1], [10, 1], [7, 2]],
  // A''
  ['F', [3, 1], [8, 1], [12, 1], [8, 1]],
  ['Dm', [5, 1], [8, 1], [12, 2]],
  ['Bb', [13, 1], [12, 0.5], [10, 0.5], [7, 1], [10, 1]],
  ['F', [8, 3], [3, 1]],
]

interface Note {
  beat: number
  freq: number
  peak: number
  decay: number
}

const NOTES: Note[] = SONG.flatMap(([chord, ...melody], bar) => {
  const start = bar * BEATS_PER_BAR
  const [bass, middle, top] = CHORDS[chord]
  let beat = start
  const tune = melody.map(([semitone, beats]) => {
    const note = { beat, freq: noteFreq(semitone), peak: 0.42, decay: 1.4 + beats * 0.5 }
    beat += beats
    return note
  })
  return [
    ...tune,
    { beat: start, freq: noteFreq(bass), peak: 0.34, decay: 2.2 },
    { beat: start + 1, freq: noteFreq(middle), peak: 0.12, decay: 0.9 },
    { beat: start + 2, freq: noteFreq(bass), peak: 0.2, decay: 1.2 },
    { beat: start + 3, freq: noteFreq(top), peak: 0.1, decay: 0.9 },
  ]
}).sort((a, b) => a.beat - b.beat)
const LOOP_SECONDS = SONG.length * BEATS_PER_BAR * SECONDS_PER_BEAT

let output: GainNode | null = null
let timer: ReturnType<typeof setInterval> | null = null
let loopStart = 0
let index = 0

function pluck(ctx: AudioContext, out: AudioNode, { freq, peak, decay }: Note, time: number): void {
  // The second partial, gone almost at once, is the "ting" of the comb.
  for (const [ratio, level, length] of [[1, peak, decay], [4, peak * 0.1, decay * 0.18]]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq * ratio
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(level, time + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length)
    osc.connect(gain).connect(out)
    osc.start(time)
    osc.stop(time + length + 0.05)
  }
}

function schedule(): void {
  const ctx = getContext()
  if (!ctx || !output || ctx.state !== 'running') return
  // After a stall (screen locked, tab throttled) start over instead of rushing to catch up.
  if (loopStart + NOTES[index].beat * SECONDS_PER_BEAT < ctx.currentTime - 0.5) {
    loopStart = ctx.currentTime + 0.1
    index = 0
  }
  for (;;) {
    const time = loopStart + NOTES[index].beat * SECONDS_PER_BEAT
    if (time > ctx.currentTime + LOOKAHEAD) return
    pluck(ctx, output, NOTES[index], time)
    if (++index === NOTES.length) {
      index = 0
      loopStart += LOOP_SECONDS
    }
  }
}

function update(): void {
  const wanted = isSoundOn() && !document.hidden
  const ctx = wanted || output ? getContext() : null
  if (!ctx) return
  if (!output) {
    output = ctx.createGain()
    output.gain.value = 0
    output.connect(getRoom(ctx))
  }
  if (wanted && !timer) {
    output.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.8)
    loopStart = ctx.currentTime + 0.15
    index = 0
    timer = setInterval(schedule, 100)
  } else if (!wanted && timer) {
    output.gain.cancelScheduledValues(ctx.currentTime)
    output.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
    clearInterval(timer)
    timer = null
  }
}

/** Makes room for a fanfare. */
export function hushBgm(seconds: number): void {
  if (!output || !timer) return
  const now = output.context.currentTime
  output.gain.cancelScheduledValues(now)
  output.gain.setTargetAtTime(HUSHED, now, 0.15)
  output.gain.setTargetAtTime(VOLUME, now + seconds, 0.8)
}

/** Call once at startup. Phones allow sound only from a touch, so it begins at the first. */
export function initSound(): void {
  // Follow the ring/silent switch (Safari 16.4+, ignored elsewhere).
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'ambient'
  // Armed for good: a call or a screen lock can stop the sound at any time, and the next
  // touch has to bring it back.
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, update, true)
  }
  document.addEventListener('visibilitychange', update)
  onSettingsChange(update)
}
