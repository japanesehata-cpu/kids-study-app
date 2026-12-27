import { describe, expect, it } from 'vitest'
import { COUNT_MAX, FRIENDS, INSTRUMENTS, type Member } from '../members'
import { CHORDS, ENDING, RECORDED, ROW_MAX, TURN, beatsOf, chordAt, marchOf, scoreOf, turnOf } from '../score'

// With the most notes, which are all the notes there are.
const everybody = FRIENDS.flatMap((friend) => INSTRUMENTS.map((instrument): Member => ({ friend, instrument, count: COUNT_MAX })))
const places = Array.from({ length: ROW_MAX }, (_, n) => Array.from({ length: n + 1 }, (_, place) => ({ place, size: n + 1 }))).flat()

it('plays only notes of the chord, whoever stands wherever', () => {
  for (const member of everybody) {
    for (const { place, size } of places) {
      const chord = CHORDS[chordAt(place, size)].map((n) => n % 12)
      for (const { pitch } of turnOf(member, chordAt(place, size))) {
        if (typeof pitch === 'number') expect(chord).toContain(pitch % 12)
        else expect(['drum', 'tambourine']).toContain(member.instrument)
      }
    }
  }
})

it('has a recording within five semitones of every note, the band and the last chord included', () => {
  const rows = places.map(({ size }) => size).flatMap((size) => everybody.map((member) => Array<Member>(size).fill(member)))
  const pitches = new Map<string, Set<number>>()
  for (const row of rows) {
    for (const { instrument, pitch } of scoreOf(row, { bandFrom: 0, ending: true }).notes) {
      if (typeof pitch === 'number') pitches.set(instrument, (pitches.get(instrument) ?? new Set()).add(pitch))
    }
  }
  expect([...pitches.keys()].sort()).toEqual(Object.keys(RECORDED).sort())
  for (const [instrument, set] of pitches) {
    for (const pitch of set) {
      const far = Math.min(...RECORDED[instrument as keyof typeof RECORDED]!.map((r) => Math.abs(r - pitch)))
      expect(far, `${instrument} ${pitch}`).toBeLessThanOrEqual(5)
    }
  }
})

it('sounds lower the larger the friend is, on every instrument and in every place', () => {
  const low = (friend: Member['friend'], instrument: Member['instrument'], place: number) =>
    Math.min(...turnOf({ friend, instrument, count: 1 }, chordAt(place, 6)).map(({ pitch }) => (typeof pitch === 'number' ? pitch : ['low', 'mid', 'high'].indexOf(pitch))))
  for (const instrument of INSTRUMENTS) {
    for (let place = 0; place < 6; place++) {
      expect(low('bear', instrument, place)).toBeLessThan(low('rabbit', instrument, place))
      expect(low('rabbit', instrument, place)).toBeLessThan(low('chick', instrument, place))
    }
  }
})

it('sounds exactly as often as the count says, within the turn', () => {
  for (const { friend, instrument } of everybody) {
    for (let count = 1; count <= COUNT_MAX; count++) {
      const times = turnOf({ friend, instrument, count }, 'C').map((n) => n.at)
      expect(new Set(times).size).toBe(count)
      expect(times).toEqual(beatsOf(count))
      expect(Math.max(...times)).toBeLessThan(TURN)
    }
  }
})

it('repeats the unit of one to three friends in the march', () => {
  const [a, b, c] = everybody
  expect(marchOf([])).toEqual([])
  expect(marchOf([a])).toEqual([a, a, a, a])
  expect(marchOf([a, b])).toEqual([a, b, a, b, a, b])
  expect(marchOf([a, b, c])).toEqual([a, b, c, a, b, c])
})

describe('a score', () => {
  const bear: Member = { friend: 'bear', instrument: 'drum', count: 1 }
  const chick: Member = { friend: 'chick', instrument: 'bell', count: 3 }

  it('goes from the first place to the last, lap after lap', () => {
    const { turns, length, ending } = scoreOf([bear, chick], { laps: 2, ending: true })
    expect(turns).toEqual([0, 1, 0, 1].map((place, i) => ({ at: i * TURN, place })))
    expect(ending).toBe(4 * TURN)
    expect(length).toBe(4 * TURN + ENDING)
  })

  it('is silent where nobody stands, but takes as long', () => {
    const { notes, turns, length } = scoreOf([bear, null, bear])
    expect(turns).toHaveLength(3)
    expect(length).toBe(3 * TURN)
    expect(notes.every(({ at }) => at < TURN || at >= 2 * TURN)).toBe(true)
  })

  it('can play only some places, with the chords of the whole row', () => {
    const row: Member[] = [bear, { friend: 'chick', instrument: 'harp', count: 2 }, bear]
    const part = scoreOf(row, { places: [1, 2, 1] })
    expect(part.turns.map(({ place }) => place)).toEqual([1, 2, 1])
    expect(part.length).toBe(3 * TURN)
    expect(part.notes.filter(({ at }) => at < TURN)).toEqual(turnOf(row[1], chordAt(1, 3)))
  })

  it('changes with the order', () => {
    expect(scoreOf([bear, chick]).notes).not.toEqual(scoreOf([chick, bear]).notes)
  })

  it('has the band only from the lap it joins', () => {
    const plain = scoreOf([bear, chick], { laps: 2 }).notes
    const banded = scoreOf([bear, chick], { laps: 2, bandFrom: 1 }).notes
    const first = (notes: typeof plain) => notes.filter(({ at }) => at < 2 * TURN)
    expect(first(banded)).toEqual(first(plain))
    expect(banded.length).toBeGreaterThan(plain.length)
  })
})
