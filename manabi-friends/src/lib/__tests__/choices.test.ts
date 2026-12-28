import { expect, it } from 'vitest'
import { generateNumericChoices } from '../choices'

it('always offers four different numbers, the right one among them', () => {
  for (const [min, max, step] of [[0, 30, 1], [10, 110, 10]]) {
    for (let correct = min; correct <= max - step; correct += step) {
      for (let i = 0; i < 50; i++) {
        const choices = generateNumericChoices(correct, min, max, step)
        expect(new Set(choices).size).toBe(4)
        expect(choices).toContain(correct)
        expect(choices.every((n) => n >= min && n <= max)).toBe(true)
      }
    }
  }
})
