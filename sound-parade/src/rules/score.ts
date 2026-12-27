import { SIZES, type Instrument, type Member, type Size } from './members'

/* Turns a row into music (docs/functional-design.md 3.2): a list of what sounds when. Times are
 * counted in eighth notes, pitches are MIDI notes. */

export const EIGHTH_SECONDS = 60 / 112 / 2
/** Every friend has two beats. */
export const TURN = 4
/** The last chord, with time to fade. */
export const ENDING = 6

type Chord = 'C' | 'Dm' | 'F' | 'G' | 'Am'
/** Semitones above C. */
export const CHORDS: Record<Chord, [number, number, number]> = {
  C: [0, 4, 7],
  Dm: [2, 5, 9],
  F: [5, 9, 12],
  G: [7, 11, 14],
  Am: [9, 12, 16],
}

/** The chord of each place, by how many there are in the row. */
const PROGRESSIONS: Chord[][] = [
  [],
  ['C'],
  ['C', 'G'],
  ['C', 'F', 'G'],
  ['C', 'Am', 'F', 'G'],
  ['C', 'Am', 'F', 'Dm', 'G'],
  ['C', 'G', 'Am', 'F', 'Dm', 'G'],
]
export const ROW_MAX = PROGRESSIONS.length - 1
export const chordAt = (place: number, size: number): Chord => PROGRESSIONS[size][place] ?? 'C'

/** The octave of each size starts at this note, always an F. */
const BASE: Record<Size, number> = { low: 53, mid: 65, high: 77 }
/** A bell sounds like one only high up. */
const SHIFT: Partial<Record<Instrument, number>> = { bell: 12 }

/** Recorded pitches (public/sounds/). The others are the nearest one, a little faster or slower. */
export const RECORDED: Partial<Record<Instrument, number[]>> = {
  marimba: [55, 65, 72, 79, 83, 89],
  bell: [68, 79, 84, 91, 96, 103],
  harp: [54, 62, 70, 78, 86, 90],
}

export type Pitch = number | Size
export interface Note {
  at: number
  instrument: Instrument
  pitch: Pitch
  volume: number
}

/** The chord's notes going up from the base, on and on. */
function stepOf(chord: Chord, base: number, step: number): number {
  const root = base + ((((CHORDS[chord][0] - base) % 12) + 12) % 12)
  const [first, ...rest] = CHORDS[chord]
  return root + [0, ...rest.map((n) => n - first)][step % 3] + 12 * Math.floor(step / 3)
}

/** Where in its turn a friend sounds. More than anyone is ever asked for sounds hurried. */
const BEATS = [[], [0], [0, 2], [0, 1, 2], [0, 1, 2, 3], [0, 0.5, 1, 1.5, 2], [0, 0.5, 1, 1.5, 2, 2.5]]
export const beatsOf = (count: number): number[] => BEATS[count] ?? []
/** Up the chord, and down again. */
const TUNE = [0, 1, 2, 1]

/** The `nth` note of a turn, counted from 0. */
export function noteOf({ friend, instrument }: Pick<Member, 'friend' | 'instrument'>, chord: Chord, nth: number, at = 0): Note {
  const pitched = RECORDED[instrument] !== undefined
  return {
    at,
    instrument,
    pitch: pitched ? stepOf(chord, BASE[SIZES[friend]], TUNE[nth % TUNE.length]) + (SHIFT[instrument] ?? 0) : SIZES[friend],
    // The first is a little stronger, as a player would do.
    volume: nth === 0 ? 1 : 0.85,
  }
}

/** What one of the row plays in its turn. */
export const turnOf = (member: Member, chord: Chord, at = 0): Note[] => beatsOf(member.count).map((beat, nth) => noteOf(member, chord, nth, at + beat))

/** Deep notes and chords under the row. */
function bandOf(chord: Chord, at: number): Note[] {
  return [
    { at, instrument: 'marimba', pitch: stepOf(chord, 53, 0), volume: 0.6 },
    { at: at + 2, instrument: 'marimba', pitch: stepOf(chord, 53, 2), volume: 0.45 },
    ...[1, 2].map((step): Note => ({ at: at + 2, instrument: 'harp', pitch: stepOf(chord, 60, step), volume: 0.35 })),
    { at: at + 2, instrument: 'tambourine', pitch: 'high', volume: 0.35 },
  ]
}

/** All together, once. */
const endingAt = (at: number): Note[] => [
  { at, instrument: 'marimba', pitch: 60, volume: 0.8 },
  ...[64, 67, 72].map((pitch): Note => ({ at, instrument: 'harp', pitch, volume: 0.6 })),
  { at, instrument: 'bell', pitch: 84, volume: 0.6 },
  { at, instrument: 'drum', pitch: 'low', volume: 0.7 },
  { at, instrument: 'tambourine', pitch: 'mid', volume: 0.6 },
]

export interface Turn {
  at: number
  place: number
}
export interface Score {
  notes: Note[]
  turns: Turn[]
  /** When the last chord sounds, if there is one. */
  ending: number | null
  length: number
}
export interface Playing {
  laps?: number
  /** From which lap on the band joins in. */
  bandFrom?: number
  ending?: boolean
  /** Not the whole row: only these places, one after the other. */
  places?: number[]
}

/** `null` is a place where nobody plays yet: its turn passes in silence. */
export function scoreOf(row: (Member | null)[], { laps = 1, bandFrom = Infinity, ending = false, places = row.map((_, i) => i) }: Playing = {}): Score {
  const notes: Note[] = []
  const turns: Turn[] = []
  for (let lap = 0; lap < laps; lap++) {
    for (const place of places) {
      const at = turns.length * TURN
      const chord = chordAt(place, row.length)
      const member = row[place]
      turns.push({ at, place })
      if (member) notes.push(...turnOf(member, chord, at))
      if (lap >= bandFrom) notes.push(...bandOf(chord, at))
    }
  }
  const end = turns.length * TURN
  if (ending) notes.push(...endingAt(end))
  return { notes: notes.sort((a, b) => a.at - b.at), turns, ending: ending ? end : null, length: end + (ending ? ENDING : 0) }
}

/** docs/functional-design.md 3.4: how a unit of one's own becomes a parade. */
export const UNIT_MAX = 3
const REPEATS = [0, 4, 3, 2]
export const marchOf = (unit: Member[]): Member[] => Array.from({ length: REPEATS[unit.length] }, () => unit).flat()
