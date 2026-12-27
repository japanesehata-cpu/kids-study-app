import { describe, expect, it } from 'vitest'
import { FRIENDS, INSTRUMENTS, MANNERS, type Member } from '../members'
import { CHORDS, ENDING, RECORDED, ROW_MAX, TURN, chordAt, hopsOf, scoreOf, turnOf } from '../score'

const everybody = FRIENDS.flatMap((friend) => INSTRUMENTS.map((instrument): Member => ({ friend, instrument })))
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
    Math.min(...turnOf({ friend, instrument }, chordAt(place, 6)).map(({ pitch }) => (typeof pitch === 'number' ? pitch : ['low', 'mid', 'high'].indexOf(pitch))))
  for (const instrument of INSTRUMENTS) {
    for (let place = 0; place < 6; place++) {
      expect(low('bear', instrument, place)).toBeLessThan(low('rabbit', instrument, place))
      expect(low('rabbit', instrument, place)).toBeLessThan(low('chick', instrument, place))
    }
  }
})

it('gives every friend a manner of its own', () => {
  const manners = FRIENDS.map((f) => JSON.stringify(MANNERS[f]))
  expect(new Set(manners).size).toBe(FRIENDS.length)
  for (const friend of FRIENDS) {
    expect(MANNERS[friend].tune).toHaveLength(MANNERS[friend].beats.length)
    // One hop for every beat that is heard.
    expect(new Set(turnOf({ friend, instrument: 'harp' }, 'C').map((n) => n.at))).toEqual(new Set(hopsOf(friend)))
  }
})

describe('a score', () => {
  const bear: Member = { friend: 'bear', instrument: 'drum' }
  const chick: Member = { friend: 'chick', instrument: 'bell' }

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

  it('can stop on the way, with the chords of the whole row', () => {
    const row = [bear, { friend: 'chick', instrument: 'harp' } as Member, bear]
    const part = scoreOf(row, { until: 2 })
    expect(part.length).toBe(2 * TURN)
    expect(part.notes).toEqual(scoreOf(row).notes.filter(({ at }) => at < 2 * TURN))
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
