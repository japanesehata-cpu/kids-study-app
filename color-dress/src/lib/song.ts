import { noteFreq } from './audio'

/** A melody over broken chords in 3/4, written down bar by bar. */
export interface Song {
  /** Beats in a minute. */
  tempo: number
  /** How long a note rings, compared to a music box. */
  ring: number
  bars: readonly Bar[]
}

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
type Bar = [chord: keyof typeof CHORDS, ...melody: [semitone: number | null, beats: number][]]

export const BEATS_PER_BAR = 3

/** For the workshop: unhurried, like thread going through cloth. 16 bars, about 33 seconds. */
export const WORKSHOP: Song = {
  tempo: 88,
  ring: 1,
  bars: [
    ['F', [8, 1], [12, 2]], ['Am', [15, 1], [12, 2]], ['Bb', [13, 1], [10, 1], [8, 1]], ['C', [7, 3]],
    ['F', [8, 1], [12, 2]], ['Dm', [17, 1], [15, 1], [12, 1]], ['Gm', [13, 1], [10, 2]], ['C', [10, 1], [7, 2]],
    ['Bb', [5, 1], [8, 1], [10, 1]], ['F', [12, 2], [8, 1]], ['Gm', [10, 1], [13, 1], [10, 1]], ['C', [7, 2], [null, 1]],
    ['F', [8, 1], [12, 2]], ['Am', [15, 1], [12, 2]], ['Bb', [10, 1], [7, 1], [5, 1]], ['F', [8, 3]],
  ],
}

/** For the ball: a bright waltz that turns and turns. 16 bars, about 17 seconds, and then the
 * same once more. */
export const WALTZ: Song = {
  tempo: 168,
  ring: 0.7,
  bars: [
    ['F', [15, 2], [12, 1]], ['F', [15, 1], [17, 1], [20, 1]], ['C', [19, 2], [15, 1]], ['C', [19, 3]],
    ['Gm', [17, 2], [13, 1]], ['C', [15, 1], [13, 1], [10, 1]], ['F', [12, 2], [8, 1]], ['F', [12, 3]],
    ['Bb', [17, 1], [20, 1], [17, 1]], ['Bb', [13, 2], [17, 1]], ['F', [15, 1], [20, 1], [15, 1]], ['F', [12, 2], [15, 1]],
    ['Gm', [13, 1], [17, 1], [13, 1]], ['C', [10, 1], [15, 1], [19, 1]], ['F', [20, 1], [15, 1], [12, 1]], ['F', [8, 2], [null, 1]],
  ],
}

export interface Note {
  beat: number
  freq: number
  peak: number
  decay: number
}

export function notesOf({ bars, ring }: Song): Note[] {
  return bars.flatMap(([chord, ...melody], bar) => {
    const start = bar * BEATS_PER_BAR
    const [bass, middle, top] = CHORDS[chord]
    let beat = start
    const tune: Note[] = []
    for (const [semitone, beats] of melody) {
      if (semitone !== null) tune.push({ beat, freq: noteFreq(semitone), peak: 0.42, decay: (1.2 + beats * 0.5) * ring })
      beat += beats
    }
    return [
      ...tune,
      { beat: start, freq: noteFreq(bass), peak: 0.34, decay: 2.2 * ring },
      { beat: start + 1, freq: noteFreq(middle), peak: 0.12, decay: 0.9 * ring },
      { beat: start + 2, freq: noteFreq(top), peak: 0.1, decay: 0.9 * ring },
    ]
  }).sort((a, b) => a.beat - b.beat)
}
