import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { generateQuestionSet } from '../progress'
import { distance, generateSpotDifferenceQuestion, MIN_DISTANCE } from '../questionGenerators/spotDifference'
import { SPOT_PICTURES } from '../spotPictures'
import type { Level, SpotDifferenceQuestion } from '../types'

const LEVELS: Level[] = [1, 2, 3, 4, 5]
const EXPECTED_DIFFS: Record<number, number> = { 1: 2, 2: 3, 3: 3, 4: 4, 5: 5 }
const IMAGES = join(__dirname, '../../../public/images/spot-pictures')

const picture = (q: SpotDifferenceQuestion) => SPOT_PICTURES.find((p) => p.id === q.scene)!
const differences = (q: SpotDifferenceQuestion) =>
  q.differences.map((id) => picture(q).changes.find((c) => c.id === id)!)

describe('まちがいさがし', () => {
  for (const scene of SPOT_PICTURES) {
    it(`${scene.id}: every picture is there and every spot lies inside the scene`, () => {
      expect(existsSync(join(IMAGES, scene.id, 'base.webp'))).toBe(true)
      expect(scene.changes.length).toBeGreaterThanOrEqual(9)
      expect(new Set(scene.changes.map((c) => c.id)).size).toBe(scene.changes.length)
      for (const change of scene.changes) {
        expect(existsSync(join(IMAGES, scene.id, `${change.id}.webp`)), change.id).toBe(true)
        for (const [left, right, top, bottom] of [change.image, change.area]) {
          expect(left).toBeGreaterThanOrEqual(0)
          expect(top).toBeGreaterThanOrEqual(0)
          expect(right).toBeLessThanOrEqual(100)
          expect(bottom).toBeLessThanOrEqual(100)
          expect(right).toBeGreaterThan(left)
          expect(bottom).toBeGreaterThan(top)
        }
      }
    })
  }

  it('has no pictures left over from a removed scene', () => {
    expect(readdirSync(IMAGES).filter((f) => !f.startsWith('.')).sort()).toEqual(SPOT_PICTURES.map((p) => p.id).sort())
  })

  for (const level of LEVELS) {
    it(`★${level}: the right number and size of differences, apart from each other, in every scene`, () => {
      const scenes = new Set<string>()
      for (let n = 0; n < 1000; n++) {
        const q = generateSpotDifferenceQuestion(level)
        scenes.add(q.scene)
        const found = differences(q)
        expect(new Set(q.differences).size, q.scene).toBe(EXPECTED_DIFFS[level])
        if (level <= 2) expect(found.every((c) => c.size === 1)).toBe(true)
        if (level === 3) expect(found.every((c) => c.size <= 2)).toBe(true)
        if (level === 5) expect(found.filter((c) => c.size > 1).length, q.scene).toBeGreaterThanOrEqual(2)
        found.forEach((a, i) =>
          found.slice(i + 1).forEach((b) => expect(distance(a, b), `${q.scene} ${a.id} ${b.id}`).toBeGreaterThanOrEqual(MIN_DISTANCE)),
        )
      }
      expect(scenes.size).toBe(SPOT_PICTURES.length)
    })
  }

  it('varies how a scene looks, not only where it differs', () => {
    const looks = new Set<string>()
    for (let n = 0; n < 60; n++) looks.add(generateSpotDifferenceQuestion(1).repainted.join(','))
    expect(looks.size).toBeGreaterThan(20)
  })

  it('does not repeat a scene within a round of five, and starts the next with one not just seen', () => {
    for (let n = 0; n < 30; n++) {
      const first = generateQuestionSet('spotDifference', 2, [], 5) as SpotDifferenceQuestion[]
      const scenes = first.map((q) => q.scene)
      expect(new Set(scenes).size).toBe(5)
      const next = generateQuestionSet('spotDifference', 2, [], 5, undefined, undefined, scenes.map((s) => `spot:${s}`))
      const unseen = SPOT_PICTURES.map((p) => p.id).filter((id) => !scenes.includes(id))
      expect((next as SpotDifferenceQuestion[]).map((q) => q.scene)).toEqual(expect.arrayContaining(unseen.slice(0, 5)))
    }
  })
})
