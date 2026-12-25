import { expect, it } from 'vitest'
import { GUIDE_START, GUIDE_STEPS, GUIDE_TARGET } from '../guide'
import { planMove } from '../move'

it('teaches a slide, then a merge, then a bloom', () => {
  let cells = GUIDE_START
  const seen = GUIDE_STEPS.map(({ dir, adds }) => {
    if (adds) {
      expect(cells[adds.cell]).toBeNull()
      cells = cells.map((p, i) => (i === adds.cell ? adds.piece : p))
    }
    const plan = planMove(cells, GUIDE_TARGET, dir)
    cells = plan.cells
    return plan.merges[0]?.kind ?? (plan.moved ? 'slide' : 'nothing')
  })
  expect(seen).toEqual(['slide', 'merge', 'bloom'])
  expect(cells.every((p) => p === null)).toBe(true)
})
