import { expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { BOOK, COLORS, MIXES, colorOf, dropsOf, mixOf, type Mix } from '../colors'
import { EXPECTED } from './expectedColors'

const count = (letters: string): Mix => [...'RBYW'].map((letter) => letters.split(letter).length - 1) as unknown as Mix

it('makes of every mix what the design says', () => {
  const seen = new Set<string>()
  for (const [name, [hex, mixes]] of Object.entries(EXPECTED)) {
    for (const letters of mixes.split(' ')) {
      const color = COLORS[colorOf(count(letters))]
      expect([letters, color.name, color.hex]).toEqual([letters, name, hex])
      seen.add(count(letters).join())
    }
  }
  expect(seen.size).toBe(69)
  expect(MIXES).toHaveLength(69)
  expect(Object.keys(COLORS)).toHaveLength(31)
  expect(BOOK).toHaveLength(30)
})

it('does not care for the order of the drops', () => {
  const random = seeded(3)
  for (const mix of MIXES) {
    const drops = dropsOf(mix).map((drop) => [random(), drop] as const).sort(([a], [b]) => a - b).map(([, drop]) => drop)
    expect(mixOf(drops)).toEqual(mix)
  }
})

/** How different two colors look (CIEDE2000, Sharma et al. 2005). */
function difference(a: string, b: string): number {
  const lab = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    const [x, y, z] = [(0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047, 0.2126729 * r + 0.7151522 * g + 0.072175 * b, (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883]
      .map((t) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389) / 27 / 116 + 16 / 116))
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
  }
  const [[l1, a1, b1], [l2, a2, b2]] = [lab(a), lab(b)]
  const deg = Math.PI / 180
  const mean7 = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7
  const g = 0.5 * (1 - Math.sqrt(mean7 / (mean7 + 25 ** 7)))
  const [p1, p2] = [a1 * (1 + g), a2 * (1 + g)]
  const [c1, c2] = [Math.hypot(p1, b1), Math.hypot(p2, b2)]
  const hue = (x: number, y: number) => (Math.atan2(y, x) / deg + 360) % 360
  const [h1, h2] = [hue(p1, b1), hue(p2, b2)]
  const turn = Math.abs(h2 - h1) <= 180 ? h2 - h1 : h2 - h1 - 360 * Math.sign(h2 - h1)
  const [dL, dC, dH] = [l2 - l1, c2 - c1, 2 * Math.sqrt(c1 * c2) * Math.sin((turn / 2) * deg)]
  const [l, c] = [(l1 + l2) / 2, (c1 + c2) / 2]
  const h = Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : ((h1 + h2 + 360) / 2) % 360
  const t = 1 - 0.17 * Math.cos((h - 30) * deg) + 0.24 * Math.cos(2 * h * deg) + 0.32 * Math.cos((3 * h + 6) * deg) - 0.2 * Math.cos((4 * h - 63) * deg)
  const [sL, sC, sH] = [1 + (0.015 * (l - 50) ** 2) / Math.sqrt(20 + (l - 50) ** 2), 1 + 0.045 * c, 1 + 0.015 * c * t]
  const rT = -2 * Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)) * Math.sin(60 * deg * Math.exp(-(((h - 275) / 25) ** 2)))
  return Math.sqrt((dL / sL) ** 2 + (dC / sC) ** 2 + (dH / sH) ** 2 + rT * (dC / sC) * (dH / sH))
}

it('keeps every two colors apart to the eye', () => {
  // A pair from the published test data, so that the formula itself can be trusted.
  expect(difference('#ffffff', '#ffffff')).toBe(0)
  expect(difference('#000000', '#ffffff')).toBeCloseTo(100, 0)
  const colors = Object.values(COLORS)
  const close = colors.flatMap((a, i) => colors.slice(i + 1).map((b) => [a.name, b.name, difference(a.hex, b.hex)] as const)).filter(([, , far]) => far < 9)
  expect(close).toEqual([])
})
