import { isSoundOn } from './settings'

/* The iPhone workarounds here follow まなびフレンズ's src/lib/sfx.ts and bgm.ts, where each
 * one was needed on a real device. Copied, not imported: the two apps stay independent. */

let context: AudioContext | null = null

export function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null
  if (!context || context.state === 'closed') context = new AudioContext()
  // Not just 'suspended': iOS parks the context in 'interrupted' after a call or a screen
  // lock, and it never comes back on its own.
  if (context.state !== 'running') void context.resume().catch(() => {})
  return context
}

export function noteFreq(semitonesFromA4: number): number {
  return 440 * 2 ** (semitonesFromA4 / 12)
}

const rooms = new WeakMap<BaseAudioContext, AudioNode>()

/** Where every sound goes: straight out, plus a little echo of a soft room, which is what
 * makes synthesized notes sound like a music box and not like a beep. */
export function getRoom(ctx: BaseAudioContext): AudioNode {
  const known = rooms.get(ctx)
  if (known) return known
  const input = ctx.createGain()
  const seconds = 1.6
  const echo = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = echo.getChannelData(channel)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  }
  const convolver = ctx.createConvolver()
  convolver.buffer = echo
  const soften = ctx.createBiquadFilter()
  soften.type = 'lowpass'
  soften.frequency.value = 2600
  const wet = ctx.createGain()
  wet.gain.value = 0.28
  // Several sounds can pile up on one turn; this keeps them from crackling.
  const limiter = ctx.createDynamicsCompressor()
  // It also lifts everything a little, and lets the first moment of a loud chord through.
  const headroom = ctx.createGain()
  headroom.gain.value = 0.85
  limiter.connect(headroom).connect(ctx.destination)
  input.connect(limiter)
  input.connect(convolver).connect(soften).connect(wet).connect(limiter)
  rooms.set(ctx, input)
  return input
}

export interface Tone {
  freq: number
  /** Glides to this frequency by the end. */
  to?: number
  at?: number
  length?: number
  volume?: number
  type?: OscillatorType
  /** Adds the bright, quickly fading overtone of a struck bell. */
  bell?: boolean
}

export function playTones(tones: Tone[]): void {
  if (!isSoundOn()) return
  const ctx = getContext()
  // Skipped rather than queued while stopped: a burst of late sounds is worse than silence.
  if (!ctx || ctx.state !== 'running') return
  const room = getRoom(ctx)
  const strike = (freq: number, to: number | undefined, start: number, length: number, volume: number, type: OscillatorType) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + length)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(gain).connect(room)
    osc.start(start)
    osc.stop(start + length + 0.02)
  }
  for (const { freq, to, at = 0, length = 0.2, volume = 0.12, type = 'sine', bell } of tones) {
    const start = ctx.currentTime + at
    strike(freq, to, start, length, volume, type)
    if (bell) strike(freq * 3, undefined, start, length * 0.35, volume * 0.22, 'sine')
  }
}

// F major pentatonic, the key of the background music: whatever sounds together, fits.
const SCALE = [0, 2, 4, 7, 9]
export const step = (n: number) => noteFreq(-4 + 12 * Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5])
export const bell = (n: number, at = 0, length = 0.5, volume = 0.1): Tone => ({ freq: step(n), at, length, volume, bell: true })

export function playTap(): void {
  playTones([{ freq: 760, to: 480, length: 0.1, volume: 0.07 }])
}
