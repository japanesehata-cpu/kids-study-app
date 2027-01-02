import { getContext, getRoom } from './audio'
import { isSoundOn, onSettingsChange } from './settings'
import { BEATS_PER_BAR, WALTZ, WORKSHOP, notesOf, type Note, type Song } from './song'

/* The background music, for a music box and synthesized, so there is no file to download. */

const VOLUME = 0.1
/** While a fanfare plays. */
const HUSHED = 0.03
const LOOKAHEAD = 0.4

const prepared = (song: Song) => ({ notes: notesOf(song), beat: 60 / song.tempo, length: (song.bars.length * BEATS_PER_BAR * 60) / song.tempo })
const SONGS = { workshop: prepared(WORKSHOP), ball: prepared(WALTZ) }
let song = SONGS.workshop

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
  if (loopStart + song.notes[index].beat * song.beat < ctx.currentTime - 0.5) {
    loopStart = ctx.currentTime + 0.1
    index = 0
  }
  for (;;) {
    const time = loopStart + song.notes[index].beat * song.beat
    if (time > ctx.currentTime + LOOKAHEAD) return
    pluck(ctx, output, song.notes[index], time)
    if (++index === song.notes.length) {
      index = 0
      loopStart += song.length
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

/** Another song from its beginning, once what is ringing has died away. */
export function setSong(next: keyof typeof SONGS): void {
  if (song === SONGS[next]) return
  song = SONGS[next]
  index = 0
  if (output) loopStart = output.context.currentTime + 0.9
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
